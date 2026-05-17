import { z } from "zod";
import { THRUST_AREAS } from "@/constants/goals";

const uomTypeSchema = z.enum([
  "NUMBER",
  "PERCENTAGE",
  "CURRENCY",
  "BOOLEAN",
  "RATING",
  "TEXT",
]);

export const createSharedGoalSchema = z.object({
  cycleId: z.string().cuid().optional(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(2000),
  thrustArea: z
    .string()
    .refine((v) => (THRUST_AREAS as readonly string[]).includes(v), "Invalid thrust area"),
  uomType: uomTypeSchema,
  target: z.string().trim().min(1).max(100),
  department: z.string().trim().max(100).optional(),
  primaryOwnerId: z.string().cuid().optional().nullable(),
});

export const updateSharedGoalSchema = createSharedGoalSchema.partial().extend({
  expectedVersion: z.number().int().positive(),
  isActive: z.boolean().optional(),
});

export const bulkAssignSchema = z.object({
  userIds: z.array(z.string().cuid()).min(1, "Select at least one employee"),
  defaultWeightage: z.number().min(10).max(100).optional(),
});

export const syncAchievementSchema = z.object({
  expectedVersion: z.number().int().positive(),
  achievementValue: z.string().trim().min(1).max(100),
  achievementPercent: z.number().min(0).max(100).optional(),
});

export const employeeSharedGoalWeightageSchema = z.object({
  sharedGoalId: z.string().cuid(),
  weightage: z.number().min(10).max(100),
});

export type CreateSharedGoalInput = z.infer<typeof createSharedGoalSchema>;
export type UpdateSharedGoalInput = z.infer<typeof updateSharedGoalSchema>;
export type BulkAssignInput = z.infer<typeof bulkAssignSchema>;
