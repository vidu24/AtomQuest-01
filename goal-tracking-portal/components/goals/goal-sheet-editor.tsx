"use client";

import { useEffect } from "react";
import { Loader2, Plus, Save, Send } from "lucide-react";
import { toast } from "sonner";
import { GOAL_LIMITS } from "@/constants/goals";
import { isWeightageTotalValid } from "@/lib/calculations/weightage";
import { goalInputSchema } from "@/lib/validations/goal-sheet";
import { useGoalSheetStore } from "@/store/goal-sheet-store";
import { Button } from "@/components/ui/button";
import { GoalFormCard } from "@/components/goals/goal-form-card";
import { GoalSheetStatusBanner } from "@/components/goals/goal-sheet-status-banner";
import { GoalsEmptyState } from "@/components/goals/goals-empty-state";
import { GoalsLoading } from "@/components/goals/goals-loading";
import { WeightageSummary } from "@/components/goals/weightage-summary";

function validateGoalsLocally(goals: ReturnType<typeof useGoalSheetStore.getState>["goals"]) {
  for (let i = 0; i < goals.length; i++) {
    const result = goalInputSchema.safeParse(goals[i]);
    if (!result.success) {
      return result.error.issues[0]?.message ?? `Goal ${i + 1} is invalid`;
    }
  }
  if (!isWeightageTotalValid(goals)) {
    return `Total weightage must equal ${GOAL_LIMITS.TARGET_WEIGHTAGE_TOTAL}%`;
  }
  return null;
}

export function GoalSheetEditor() {
  const {
    sheet,
    goals,
    isLoading,
    isSaving,
    isSubmitting,
    error,
    fetchCurrentSheet,
    addGoal,
    updateGoal,
    removeGoal,
    saveDraft,
    submitSheet,
    setGoals,
  } = useGoalSheetStore();

  useEffect(() => {
    fetchCurrentSheet();
  }, [fetchCurrentSheet]);

  const editable =
    sheet?.status === "DRAFT" ||
    sheet?.status === "REVISION_REQUESTED" ||
    sheet?.status === "REJECTED";
  const isLocked = sheet?.status === "APPROVED";
  const showEditor = sheet || goals.length > 0;

  async function handleSaveDraft() {
    const validationError = validateGoalsLocally(goals);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    try {
      await saveDraft();
      toast.success("Draft saved");
    } catch {
      toast.error(useGoalSheetStore.getState().error ?? "Failed to save draft");
    }
  }

  async function handleSubmit() {
    const validationError = validateGoalsLocally(goals);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    try {
      await submitSheet();
      toast.success("Goal sheet submitted for approval");
    } catch {
      toast.error(useGoalSheetStore.getState().error ?? "Failed to submit");
    }
  }

  if (isLoading) {
    return <GoalsLoading />;
  }

  if (!showEditor) {
    return (
      <GoalsEmptyState
        onStart={() => setGoals([{ title: "", description: "", thrustArea: "", uomType: "NUMBER", target: "", weightage: 10 }])}
      />
    );
  }

  return (
    <div className="space-y-6">
      {sheet ? (
        <GoalSheetStatusBanner
          status={sheet.status}
          rejectionReason={sheet.rejectionReason}
          cycleName={sheet.cycle?.name}
        />
      ) : null}

      {error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <WeightageSummary goals={goals} />

      <div className="space-y-4">
        {goals.map((goal, index) => (
          <GoalFormCard
            key={goal.id ?? `goal-${index}`}
            index={index}
            goal={goal}
                    disabled={!editable || isSaving || isSubmitting || isLocked}
                    canRemove={goals.length > 1 && editable && !goal.sharedGoalId}
                    isSharedLinked={Boolean(goal.sharedGoalId)}
                    isLocked={Boolean(
                      (goal as { isLocked?: boolean }).isLocked ?? isLocked,
                    )}
                    onChange={(updated) => updateGoal(index, updated)}
            onRemove={() => removeGoal(index)}
          />
        ))}
      </div>

      {editable ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => addGoal()}
            disabled={
              goals.length >= GOAL_LIMITS.MAX_GOALS || isSaving || isSubmitting
            }
          >
            <Plus className="mr-2 size-4" />
            Add goal ({goals.length}/{GOAL_LIMITS.MAX_GOALS})
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={handleSaveDraft}
              disabled={isSaving || isSubmitting}
            >
              {isSaving ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Save className="mr-2 size-4" />
              )}
              Save draft
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving || isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Send className="mr-2 size-4" />
              )}
              Submit for approval
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
