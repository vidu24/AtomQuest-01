"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckInGoalStatus, Goal, GoalSheet } from "@prisma/client";
import { SaveCheckInInput } from "@/lib/validations/checkin";
import { calculateProgress } from "@/lib/calculations/progress";
import { ProgressBadge } from "./ProgressBadge";
import { GoalStatusBadge } from "./GoalStatusBadge";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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

type GoalSheetWithGoals = GoalSheet & { goals: Goal[] };

const GOAL_STATUS_OPTIONS: { value: CheckInGoalStatus; label: string }[] = [
  { value: CheckInGoalStatus.NOT_STARTED, label: "Not Started" },
  { value: CheckInGoalStatus.ON_TRACK, label: "On Track" },
  { value: CheckInGoalStatus.COMPLETED, label: "Completed" },
];

interface CheckInFormProps {
  goalSheet: GoalSheetWithGoals;
  quarter: number;
  year: number;
  existingData?: {
    id: string;
    status: string;
    entries: {
      goalId: string;
      actualValue: string | null;
      goalStatus?: CheckInGoalStatus;
      narrative: string | null;
      achievementPercent: number | null;
    }[];
  };
}

export function CheckInForm({ goalSheet, quarter, year, existingData }: CheckInFormProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [entries, setEntries] = useState(() => {
    return goalSheet.goals.map((goal) => {
      const existing = existingData?.entries.find((e) => e.goalId === goal.id);
      return {
        goalId: goal.id,
        actualValue: existing?.actualValue || "",
        goalStatus: existing?.goalStatus ?? CheckInGoalStatus.NOT_STARTED,
        narrative: existing?.narrative || "",
        achievementPercent: existing?.achievementPercent || 0,
        target: goal.target,
        title: goal.title,
        trackingType: goal.trackingType,
        uomType: goal.uomType,
      };
    });
  });

  const isReadOnly =
    existingData?.status === "SUBMITTED" || existingData?.status === "REVIEWED";

  const handleValueChange = (
    goalId: string,
    field: "actualValue" | "narrative" | "goalStatus",
    value: string
  ) => {
    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.goalId !== goalId) return entry;
        const newEntry = { ...entry, [field]: value };
        if (field === "actualValue") {
          newEntry.achievementPercent = calculateProgress(
            entry.target,
            value,
            entry.trackingType
          );
          if (value.trim() && entry.goalStatus === CheckInGoalStatus.NOT_STARTED) {
            newEntry.goalStatus = CheckInGoalStatus.ON_TRACK;
          }
        }
        if (field === "goalStatus") {
          newEntry.goalStatus = value as CheckInGoalStatus;
        }
        return newEntry;
      })
    );
  };

  const handleSave = async (submit: boolean = false) => {
    if (submit) {
      const isValid = entries.every((e) => e.actualValue.trim().length > 0);
      if (!isValid) {
        toast.error("Please provide an actual value for all goals before submitting.");
        return;
      }
    }

    try {
      if (submit) setIsSubmitting(true);
      else setIsSaving(true);

      const payload: SaveCheckInInput = {
        goalSheetId: goalSheet.id,
        quarter,
        year,
        entries: entries.map((e) => ({
          goalId: e.goalId,
          actualValue: e.actualValue,
          goalStatus: e.goalStatus,
          narrative: e.narrative,
        })),
      };

      const res = await fetch("/api/checkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();

      if (submit) {
        const submitRes = await fetch(`/api/checkins/${data.data.id}/submit`, {
          method: "POST",
        });
        if (!submitRes.ok) throw new Error(await submitRes.text());
        toast.success("Check-in submitted successfully!");
      } else {
        toast.success("Draft saved successfully!");
      }

      router.refresh();
      if (submit) router.push("/employee/checkins");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      toast.error(message);
    } finally {
      setIsSaving(false);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Q{quarter} {year} Check-in
          </h2>
          <p className="text-muted-foreground">
            Log your actual achievements against your planned targets.
          </p>
        </div>
        {existingData?.status && (
          <div className="px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm font-medium">
            {existingData.status}
          </div>
        )}
      </div>

      <div className="space-y-8">
        {entries.map((entry, index) => (
          <Card key={entry.goalId}>
            <CardHeader className="pb-4 border-b">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">
                    Goal {index + 1}: {entry.title}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {entry.uomType} · {entry.trackingType.replace("_", " ")}
                  </CardDescription>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <ProgressBadge progress={entry.achievementPercent} />
                  {isReadOnly ? (
                    <GoalStatusBadge status={entry.goalStatus} />
                  ) : null}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              {/* Planned vs Actual */}
              <div className="grid gap-4 md:grid-cols-2 rounded-lg border bg-muted/30 p-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Planned (Target)
                  </p>
                  <p className="text-xl font-semibold text-foreground">{entry.target}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Actual
                  </p>
                  {isReadOnly ? (
                    <p className="text-xl font-semibold text-primary">
                      {entry.actualValue || "—"}
                    </p>
                  ) : (
                    <Input
                      id={`actual-${entry.goalId}`}
                      placeholder="Enter actual value..."
                      value={entry.actualValue}
                      onChange={(e) =>
                        handleValueChange(entry.goalId, "actualValue", e.target.value)
                      }
                      className="text-lg font-medium"
                    />
                  )}
                </div>
              </div>

              {!isReadOnly && (
                <div className="space-y-2">
                  <Label>Goal Status</Label>
                  <Select
                    value={entry.goalStatus}
                    onValueChange={(v) =>
                      handleValueChange(entry.goalId, "goalStatus", v ?? CheckInGoalStatus.NOT_STARTED)
                    }
                  >
                    <SelectTrigger className="w-full md:w-64">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {GOAL_STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor={`narrative-${entry.goalId}`}>
                  Achievement Narrative (Optional)
                </Label>
                <Textarea
                  id={`narrative-${entry.goalId}`}
                  placeholder="Structured context: blockers, wins, evidence..."
                  value={entry.narrative}
                  onChange={(e) =>
                    handleValueChange(entry.goalId, "narrative", e.target.value)
                  }
                  disabled={isReadOnly}
                  className="resize-none"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!isReadOnly && (
        <div className="flex items-center justify-end space-x-4">
          <Button
            variant="outline"
            onClick={() => handleSave(false)}
            disabled={isSaving || isSubmitting}
          >
            {isSaving ? "Saving..." : "Save Draft"}
          </Button>
          <Button onClick={() => handleSave(true)} disabled={isSaving || isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit Check-in"}
          </Button>
        </div>
      )}
    </div>
  );
}
