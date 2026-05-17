"use client";

import { create } from "zustand";
import type { GoalFormValues, SerializedGoalSheet } from "@/types/goal-sheet";
import type { ApiResponse } from "@/types";

type GoalSheetState = {
  sheet: SerializedGoalSheet | null;
  goals: GoalFormValues[];
  isLoading: boolean;
  isSaving: boolean;
  isSubmitting: boolean;
  error: string | null;
  setSheet: (sheet: SerializedGoalSheet | null) => void;
  setGoals: (goals: GoalFormValues[]) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setSubmitting: (submitting: boolean) => void;
  setError: (error: string | null) => void;
  addGoal: (goal?: Partial<GoalFormValues>) => void;
  updateGoal: (index: number, goal: GoalFormValues) => void;
  removeGoal: (index: number) => void;
  fetchCurrentSheet: () => Promise<void>;
  saveDraft: () => Promise<SerializedGoalSheet | null>;
  submitSheet: () => Promise<SerializedGoalSheet | null>;
};

const emptyGoal = (): GoalFormValues => ({
  title: "",
  description: "",
  thrustArea: "",
  uomType: "NUMBER",
  target: "",
  weightage: 10,
});

async function parseApiResponse<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success) {
    throw new Error(json.error ?? "Request failed");
  }
  return json.data as T;
}

export const useGoalSheetStore = create<GoalSheetState>((set, get) => ({
  sheet: null,
  goals: [emptyGoal()],
  isLoading: false,
  isSaving: false,
  isSubmitting: false,
  error: null,

  setSheet: (sheet) => {
    set({
      sheet,
      goals:
        sheet?.goals.map((g) => ({
          id: g.id,
          title: g.title,
          description: g.description,
          thrustArea: g.thrustArea,
          uomType: g.uomType,
          target: g.target,
          weightage: g.weightage,
          sharedGoalId: g.sharedGoalId,
        })) ?? [emptyGoal()],
    });
  },

  setGoals: (goals) => set({ goals }),
  setLoading: (isLoading) => set({ isLoading }),
  setSaving: (isSaving) => set({ isSaving }),
  setSubmitting: (isSubmitting) => set({ isSubmitting }),
  setError: (error) => set({ error }),

  addGoal: (partial) => {
    const { goals } = get();
    if (goals.length >= 8) return;
    set({ goals: [...goals, { ...emptyGoal(), ...partial }] });
  },

  updateGoal: (index, goal) => {
    const { goals } = get();
    const next = [...goals];
    next[index] = goal;
    set({ goals: next });
  },

  removeGoal: (index) => {
    const { goals } = get();
    if (goals.length <= 1) return;
    set({ goals: goals.filter((_, i) => i !== index) });
  },

  fetchCurrentSheet: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/goals/sheets?current=true");
      const sheet = await parseApiResponse<SerializedGoalSheet | null>(res);
      get().setSheet(sheet);
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Failed to load goal sheet" });
    } finally {
      set({ isLoading: false });
    }
  },

  saveDraft: async () => {
    const { sheet, goals } = get();
    const payload = { goals };

    set({ isSaving: true, error: null });
    const previousSheet = sheet;
    const previousGoals = goals;

    try {
      let res: Response;
      if (sheet?.id) {
        res = await fetch(`/api/goals/sheets/${sheet.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch("/api/goals/sheets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const updated = await parseApiResponse<SerializedGoalSheet>(res);
      get().setSheet(updated);
      return updated;
    } catch (e) {
      set({ sheet: previousSheet, goals: previousGoals });
      const message = e instanceof Error ? e.message : "Failed to save draft";
      set({ error: message });
      throw e;
    } finally {
      set({ isSaving: false });
    }
  },

  submitSheet: async () => {
    const { sheet, goals } = get();
    if (!sheet?.id) {
      const saved = await get().saveDraft();
      if (!saved?.id) throw new Error("Create a draft before submitting");
    }

    const sheetId = get().sheet?.id;
    if (!sheetId) throw new Error("No goal sheet to submit");

    set({ isSubmitting: true, error: null });
    const previousSheet = get().sheet;

    try {
      const res = await fetch(`/api/goals/sheets/${sheetId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goals }),
      });
      const updated = await parseApiResponse<SerializedGoalSheet>(res);
      get().setSheet(updated);
      return updated;
    } catch (e) {
      set({ sheet: previousSheet });
      const message = e instanceof Error ? e.message : "Failed to submit";
      set({ error: message });
      throw e;
    } finally {
      set({ isSubmitting: false });
    }
  },
}));
