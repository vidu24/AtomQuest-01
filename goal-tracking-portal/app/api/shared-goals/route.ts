import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { createSharedGoalSchema } from "@/lib/validations/shared-goal";
import { createSharedGoal, listSharedGoals, serializeSharedGoal } from "@/services/shared-goal.service";

export async function GET(request: Request) {
  const { error } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error) return error;

  const cycleId = new URL(request.url).searchParams.get("cycleId") ?? undefined;
  const goals = await listSharedGoals(cycleId);
  return apiSuccess(goals.map(serializeSharedGoal));
}

export async function POST(request: Request) {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const body = await request.json().catch(() => null);
  const parsed = createSharedGoalSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
  }

  try {
    const goal = await createSharedGoal(session.user.id, parsed.data, session.user.id);
    return apiSuccess(serializeSharedGoal(goal), 201);
  } catch (e) {
    if (e instanceof Error && e.message === "NO_ACTIVE_CYCLE") {
      return apiError("No active goal cycle", 400);
    }
    return apiError("Failed to create shared goal", 500);
  }
}
