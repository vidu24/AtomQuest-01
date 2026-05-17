import type { GoalInput } from "@/lib/validations/goal-sheet";
import type { SharedGoal } from "@prisma/client";

/**
 * Employees may only change weightage on shared-linked goals.
 * Title, target, and other fields come from the SharedGoal master record.
 */
export function applySharedGoalRestrictions(
  goals: GoalInput[],
  sharedGoalsById: Map<string, SharedGoal>,
): GoalInput[] {
  return goals.map((goal) => {
    if (!goal.sharedGoalId) return goal;
    const master = sharedGoalsById.get(goal.sharedGoalId);
    if (!master) return goal;
    return {
      ...goal,
      title: master.title,
      description: master.description,
      thrustArea: master.thrustArea,
      uomType: master.uomType,
      target: master.target,
    };
  });
}

export function isSharedLinkedGoal(goal: { sharedGoalId?: string | null }): boolean {
  return Boolean(goal.sharedGoalId);
}
