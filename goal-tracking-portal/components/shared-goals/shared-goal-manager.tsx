"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Users } from "lucide-react";
import { THRUST_AREAS, UOM_TYPES } from "@/constants/goals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { ApiResponse } from "@/types";

type SharedGoalRow = {
  id: string;
  title: string;
  target: string;
  thrustArea: string;
  uomType: string;
  department: string | null;
  version: number;
  isActive: boolean;
  achievementValue: string | null;
  achievementPercent: number | null;
  cycle: { name: string };
  primaryOwner: { id: string; name: string | null } | null;
  assignments: { user: { id: string; name: string | null; email: string } }[];
  assignmentCount: number;
};

type TeamMember = { id: string; name: string | null; email: string };

const emptyForm = {
  title: "",
  description: "",
  thrustArea: THRUST_AREAS[0],
  uomType: "PERCENTAGE" as const,
  target: "",
  department: "",
};

export function SharedGoalManager() {
  const [goals, setGoals] = useState<SharedGoalRow[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [assignIds, setAssignIds] = useState<string[]>([]);
  const [selectedGoal, setSelectedGoal] = useState<SharedGoalRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, tRes] = await Promise.all([
        fetch("/api/shared-goals"),
        fetch("/api/manager/team"),
      ]);
      const gJson = (await gRes.json()) as ApiResponse<SharedGoalRow[]>;
      const tJson = (await tRes.json()) as ApiResponse<
        { user: TeamMember }[]
      >;
      if (gJson.success && gJson.data) setGoals(gJson.data);
      if (tJson.success && tJson.data) {
        const members = tJson.data.map((s) => s.user);
        const unique = Array.from(new Map(members.map((m) => [m.id, m])).values());
        setTeam(unique);
      }
    } catch {
      toast.error("Failed to load shared goals");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/shared-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as ApiResponse<unknown>;
      if (!res.ok || !json.success) throw new Error(json.error);
      toast.success("Shared KPI created");
      setForm(emptyForm);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Create failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleBulkAssign() {
    if (!selectedGoal || assignIds.length === 0) {
      toast.error("Select employees to assign");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/shared-goals/${selectedGoal.id}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: assignIds, defaultWeightage: 10 }),
      });
      const json = (await res.json()) as ApiResponse<unknown>;
      if (!res.ok || !json.success) throw new Error(json.error);
      toast.success(`Assigned to ${assignIds.length} employee(s)`);
      setAssignIds([]);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Assign failed");
    } finally {
      setSaving(false);
    }
  }

  function toggleAssign(userId: string) {
    setAssignIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading shared goals...</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create departmental KPI</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={handleCreate}>
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
                rows={2}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Thrust area</Label>
                <Select
                  value={form.thrustArea}
                  onValueChange={(v) => setForm({ ...form, thrustArea: v ?? form.thrustArea })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {THRUST_AREAS.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>UoM</Label>
                <Select
                  value={form.uomType}
                  onValueChange={(v) =>
                    setForm({ ...form, uomType: (v ?? "PERCENTAGE") as typeof form.uomType })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UOM_TYPES.map((u) => (
                      <SelectItem key={u.value} value={u.value}>
                        {u.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Target (read-only for assignees)</Label>
              <Input
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Plus className="mr-2 size-4" />}
              Create shared KPI
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Active shared KPIs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">No shared goals yet</p>
          ) : (
            goals.map((g) => (
              <div key={g.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm">{g.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Target: {g.target} · {g.cycle.name}
                    </p>
                  </div>
                  <Badge variant="outline">{g.assignmentCount} linked</Badge>
                </div>
                {g.achievementValue ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Achievement: {g.achievementValue}
                    {g.achievementPercent != null ? ` (${g.achievementPercent}%)` : ""}
                  </p>
                ) : null}
                <Sheet>
                  <SheetTrigger
                    render={
                      <Button
                        size="sm"
                        variant="secondary"
                        className="mt-3"
                        onClick={() => {
                          setSelectedGoal(g);
                          setAssignIds(g.assignments.map((a) => a.user.id));
                        }}
                      />
                    }
                  >
                    <Users className="mr-2 size-3" />
                    Bulk assign
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Assign: {g.title}</SheetTitle>
                    </SheetHeader>
                    <p className="mb-4 text-sm text-muted-foreground">
                      Employees can only edit weightage. Title and target sync from this KPI.
                    </p>
                    <ul className="max-h-[50vh] space-y-2 overflow-y-auto">
                      {team.map((m) => (
                        <li key={m.id}>
                          <label className="flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm">
                            <input
                              type="checkbox"
                              checked={assignIds.includes(m.id)}
                              onChange={() => toggleAssign(m.id)}
                            />
                            <span>{m.name ?? m.email}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <Button className="mt-4 w-full" onClick={handleBulkAssign} disabled={saving}>
                      {saving ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                      ) : null}
                      Save assignments
                    </Button>
                  </SheetContent>
                </Sheet>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
