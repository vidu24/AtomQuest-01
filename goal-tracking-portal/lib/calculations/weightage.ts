import { GOAL_LIMITS } from "@/constants/goals";

export type WeightableGoal = {
  weightage: number;
};

export function sumWeightage(goals: WeightableGoal[]): number {
  return goals.reduce((sum, g) => sum + Number(g.weightage), 0);
}

export function isWeightageTotalValid(goals: WeightableGoal[]): boolean {
  const total = sumWeightage(goals);
  return (
    Math.abs(total - GOAL_LIMITS.TARGET_WEIGHTAGE_TOTAL) <=
    GOAL_LIMITS.WEIGHTAGE_TOLERANCE
  );
}

export function remainingWeightage(goals: WeightableGoal[]): number {
  return GOAL_LIMITS.TARGET_WEIGHTAGE_TOTAL - sumWeightage(goals);
}

export function canAddGoal(currentCount: number): boolean {
  return currentCount < GOAL_LIMITS.MAX_GOALS;
}
