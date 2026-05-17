"use client";

import { GOAL_LIMITS } from "@/constants/goals";
import { remainingWeightage, sumWeightage } from "@/lib/calculations/weightage";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { GoalFormValues } from "@/types/goal-sheet";

type WeightageSummaryProps = {
  goals: GoalFormValues[];
};

export function WeightageSummary({ goals }: WeightageSummaryProps) {
  const total = sumWeightage(goals);
  const remaining = remainingWeightage(goals);
  const isValid =
    Math.abs(total - GOAL_LIMITS.TARGET_WEIGHTAGE_TOTAL) <=
    GOAL_LIMITS.WEIGHTAGE_TOLERANCE;

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Weightage allocation</p>
          <p className="text-xs text-muted-foreground">
            Total must equal {GOAL_LIMITS.TARGET_WEIGHTAGE_TOTAL}% · min{" "}
            {GOAL_LIMITS.MIN_WEIGHTAGE}% per goal
          </p>
        </div>
        <Badge variant={isValid ? "default" : "destructive"}>
          {total.toFixed(1)}% / {GOAL_LIMITS.TARGET_WEIGHTAGE_TOTAL}%
        </Badge>
      </div>
      <Progress value={Math.min(total, 100)} className="h-2" />
      <p
        className={cn(
          "mt-2 text-xs",
          isValid ? "text-muted-foreground" : "text-destructive font-medium",
        )}
      >
        {isValid
          ? "Weightage is balanced."
          : remaining > 0
            ? `${remaining.toFixed(1)}% remaining to allocate`
            : `${Math.abs(remaining).toFixed(1)}% over the limit`}
      </p>
    </div>
  );
}
