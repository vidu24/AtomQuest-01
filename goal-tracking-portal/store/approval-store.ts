"use client";

import { create } from "zustand";
import type { ApiResponse } from "@/types";
import type { GoalFormValues, SerializedGoalSheet } from "@/types/goal-sheet";

type PendingApproval = {
  id: string;
  goalSheetId: string;
  createdAt: string;
  goalSheet: {
    id: string;
    status: string;
    version: number;
    user: { id: string; name: string | null; email: string; department: string | null };
    cycle: { id: string; name: string };
    goals: { id: string }[];
  };
};

type TimelineEvent = {
  id: string;
  type: string;
  action: string;
  title: string;
  description?: string;
  actor?: string;
  createdAt: string;
};

type ApprovalState = {
  pending: PendingApproval[];
  selectedApprovalId: string | null;
  sheet: SerializedGoalSheet | null;
  goals: GoalFormValues[];
  timeline: TimelineEvent[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  fetchPending: () => Promise<void>;
  selectApproval: (approvalId: string) => Promise<void>;
  setGoals: (goals: GoalFormValues[]) => void;
  updateGoal: (index: number, goal: GoalFormValues) => void;
  saveReview: () => Promise<void>;
  approve: (comments?: string) => Promise<void>;
  reject: (comments: string) => Promise<void>;
  requestRevision: (comments: string) => Promise<void>;
};

async function parseApi<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success) throw new Error(json.error ?? "Request failed");
  return json.data as T;
}

function sheetToGoals(sheet: SerializedGoalSheet): GoalFormValues[] {
  return sheet.goals.map((g) => ({
    id: g.id,
    title: g.title,
    description: g.description,
    thrustArea: g.thrustArea,
    uomType: g.uomType,
    target: g.target,
    weightage: g.weightage,
    sharedGoalId: g.sharedGoalId,
  }));
}

export const useApprovalStore = create<ApprovalState>((set, get) => ({
  pending: [],
  selectedApprovalId: null,
  sheet: null,
  goals: [],
  timeline: [],
  isLoading: false,
  isSaving: false,
  error: null,

  fetchPending: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/approvals");
      const data = await parseApi<PendingApproval[]>(res);
      set({ pending: data });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Failed to load approvals" });
    } finally {
      set({ isLoading: false });
    }
  },

  selectApproval: async (approvalId) => {
    set({ isLoading: true, error: null, selectedApprovalId: approvalId });
    try {
      const [approvalRes, timelineRes] = await Promise.all([
        fetch(`/api/approvals/${approvalId}`),
        fetch(`/api/approvals/${approvalId}`).then(async (r) => {
          const a = await parseApi<{ goalSheet: SerializedGoalSheet }>(r);
          return fetch(`/api/goals/sheets/${a.goalSheet.id}/timeline`);
        }),
      ]);
      const approval = await parseApi<{
        id: string;
        goalSheet: SerializedGoalSheet;
      }>(approvalRes);
      const timeline = await parseApi<TimelineEvent[]>(timelineRes);
      set({
        sheet: approval.goalSheet,
        goals: sheetToGoals(approval.goalSheet),
        timeline,
      });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Failed to load approval" });
    } finally {
      set({ isLoading: false });
    }
  },

  setGoals: (goals) => set({ goals }),
  updateGoal: (index, goal) => {
    const goals = [...get().goals];
    goals[index] = goal;
    set({ goals });
  },

  saveReview: async () => {
    const { sheet, goals } = get();
    if (!sheet) return;
    set({ isSaving: true, error: null });
    try {
      const res = await fetch(`/api/goals/sheets/${sheet.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: sheet.version, goals }),
      });
      const updated = await parseApi<SerializedGoalSheet>(res);
      set({ sheet: updated, goals: sheetToGoals(updated) });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Failed to save" });
      throw e;
    } finally {
      set({ isSaving: false });
    }
  },

  approve: async (comments) => {
    const { selectedApprovalId, sheet } = get();
    if (!selectedApprovalId || !sheet) return;
    set({ isSaving: true });
    try {
      const res = await fetch(`/api/approvals/${selectedApprovalId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: sheet.version, comments }),
      });
      const updated = await parseApi<SerializedGoalSheet>(res);
      set({ sheet: updated, goals: sheetToGoals(updated) });
      await get().fetchPending();
    } finally {
      set({ isSaving: false });
    }
  },

  reject: async (comments) => {
    const { selectedApprovalId, sheet } = get();
    if (!selectedApprovalId || !sheet) return;
    set({ isSaving: true });
    try {
      const res = await fetch(`/api/approvals/${selectedApprovalId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: sheet.version, comments }),
      });
      const updated = await parseApi<SerializedGoalSheet>(res);
      set({ sheet: updated, goals: sheetToGoals(updated) });
      await get().fetchPending();
    } finally {
      set({ isSaving: false });
    }
  },

  requestRevision: async (comments) => {
    const { selectedApprovalId, sheet } = get();
    if (!selectedApprovalId || !sheet) return;
    set({ isSaving: true });
    try {
      const res = await fetch(`/api/approvals/${selectedApprovalId}/revision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: sheet.version, comments }),
      });
      const updated = await parseApi<SerializedGoalSheet>(res);
      set({ sheet: updated, goals: sheetToGoals(updated) });
      await get().fetchPending();
    } finally {
      set({ isSaving: false });
    }
  },
}));
