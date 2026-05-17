import { Role } from "@prisma/client";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { createGoalCycle, listGoalCycles } from "@/services/cycle.service";

const createCycleSchema = z.object({
  name: z.string().min(2).max(120),
  year: z.number().int().min(2000).max(2100),
  quarter: z.number().int().min(1).max(4).nullable().optional(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  setActive: z.boolean().optional(),
});

export async function GET() {
  const { error, session } = await requireSession([Role.ADMIN]);
  if (error || !session) return error;

  const cycles = await listGoalCycles();
  return apiSuccess(cycles);
}

export async function POST(request: Request) {
  const { error, session } = await requireSession([Role.ADMIN]);
  if (error || !session) return error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON", 400);
  }

  const parsed = createCycleSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Validation failed", 422);
  }

  try {
    const cycle = await createGoalCycle({
      name: parsed.data.name,
      year: parsed.data.year,
      quarter: parsed.data.quarter,
      startDate: new Date(parsed.data.startDate),
      endDate: new Date(parsed.data.endDate),
      setActive: parsed.data.setActive,
    });
    return apiSuccess(cycle, 201);
  } catch {
    return apiError("Could not create cycle (duplicate year/quarter?)", 409);
  }
}
