import { z } from "zod";
import { GOAL_LIMITS, THRUST_AREAS } from "@/constants/goals";
import { isWeightageTotalValid } from "@/lib/calculations/weightage";

const uomTypeSchema = z.enum([
  "NUMBER",
  "PERCENTAGE",
  "CURRENCY",
  "BOOLEAN",
  "RATING",
  "TEXT",
]);

export const goalInputSchema = z.object({
  id: z.string().cuid().optional(),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must be at most 200 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description must be at most 2000 characters"),
  thrustArea: z
    .string()
    .trim()
    .refine((v) => (THRUST_AREAS as readonly string[]).includes(v), {
      message: "Select a valid thrust area",
    }),
  uomType: uomTypeSchema,
  target: z
    .string()
    .trim()
    .min(1, "Target is required")
    .max(100, "Target must be at most 100 characters"),
  weightage: z
    .number()
    .min(
      GOAL_LIMITS.MIN_WEIGHTAGE,
      `Each goal must be at least ${GOAL_LIMITS.MIN_WEIGHTAGE}%`,
    )
    .max(
      GOAL_LIMITS.MAX_WEIGHTAGE,
      `Each goal cannot exceed ${GOAL_LIMITS.MAX_WEIGHTAGE}%`,
    ),
  sharedGoalId: z.string().cuid().optional().nullable(),
  sortOrder: z.number().int().min(0).optional(),
});

export const saveGoalSheetSchema = z
  .object({
    cycleId: z.string().cuid().optional(),
    goals: z
      .array(goalInputSchema)
      .min(GOAL_LIMITS.MIN_GOALS, "Add at least one goal")
      .max(GOAL_LIMITS.MAX_GOALS, `Maximum ${GOAL_LIMITS.MAX_GOALS} goals allowed`),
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

export const submitGoalSheetSchema = saveGoalSheetSchema;

export type GoalInput = z.infer<typeof goalInputSchema>;
export type SaveGoalSheetInput = z.infer<typeof saveGoalSheetSchema>;
