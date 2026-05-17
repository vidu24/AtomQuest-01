import { z } from "zod";
import { CheckInGoalStatus } from "@prisma/client";

export const checkInEntrySchema = z.object({
  id: z.string().cuid().optional(),
  goalId: z.string().cuid(),
  actualValue: z.string().trim().max(100).default(""),
  goalStatus: z.nativeEnum(CheckInGoalStatus).default(CheckInGoalStatus.NOT_STARTED),
  narrative: z.string().trim().max(1000, "Narrative must be under 1000 characters").optional(),
});

export const saveCheckInSchema = z.object({
  quarter: z.number().int().min(1).max(4),
  year: z.number().int().min(2000),
  goalSheetId: z.string().cuid(),
  entries: z.array(checkInEntrySchema).min(1, "At least one check-in entry is required"),
});

export const submitCheckInSchema = saveCheckInSchema;

export const reviewCheckInSchema = z.object({
  comments: z.string().trim().min(5, "Review comment is required").max(2000),
});

export type CheckInEntryInput = z.infer<typeof checkInEntrySchema>;
export type SaveCheckInInput = z.infer<typeof saveCheckInSchema>;
export type ReviewCheckInInput = z.infer<typeof reviewCheckInSchema>;
