import { z } from "zod";
import { goalInputSchema } from "@/lib/validations/goal-sheet";
import { isWeightageTotalValid } from "@/lib/calculations/weightage";
import { GOAL_LIMITS } from "@/constants/goals";

export const managerReviewGoalSchema = goalInputSchema.extend({
  id: z.string().cuid().optional(),
});

export const managerReviewSheetSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    goals: z.array(managerReviewGoalSchema).min(1).max(GOAL_LIMITS.MAX_GOALS),
    comments: z.string().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (!isWeightageTotalValid(data.goals)) {
      ctx.addIssue({
        code: "custom",
        message: `Total weightage must equal ${GOAL_LIMITS.TARGET_WEIGHTAGE_TOTAL}%`,
        path: ["goals"],
      });
    }
  });

export const approvalDecisionSchema = z.object({
  expectedVersion: z.number().int().positive(),
  comments: z.string().max(2000).optional(),
});

export const revisionRequestSchema = z.object({
  expectedVersion: z.number().int().positive(),
  comments: z.string().min(5, "Please provide feedback for rework").max(2000),
});

export type ManagerReviewSheetInput = z.infer<typeof managerReviewSheetSchema>;
export type ApprovalDecisionInput = z.infer<typeof approvalDecisionSchema>;
