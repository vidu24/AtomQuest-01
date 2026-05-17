import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { isConcurrencyError } from "@/lib/errors/concurrency";
import { syncAchievementSchema } from "@/lib/validations/shared-goal";
import {
  getSharedGoalById,
  serializeSharedGoal,
  syncSharedGoalAchievement,
} from "@/services/shared-goal.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.EMPLOYEE, Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = syncAchievementSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
  }

  const shared = await getSharedGoalById(id);
  if (!shared) return apiError("Shared goal not found", 404);

  if (
    session.user.role === Role.EMPLOYEE &&
    shared.primaryOwnerId !== session.user.id
  ) {
    return apiError("Only the primary owner can update achievement", 403);
  }

  try {
    const updated = await syncSharedGoalAchievement(
      id,
      shared.primaryOwnerId ?? session.user.id,
      parsed.data,
      session.user.id,
    );
    return apiSuccess(serializeSharedGoal(updated));
  } catch (e) {
    if (isConcurrencyError(e)) {
      return apiError("Achievement was updated elsewhere. Refresh and retry.", 409);
    }
    if (e instanceof Error && e.message === "NOT_PRIMARY_OWNER") {
      return apiError("Only the primary owner can sync achievement", 403);
    }
    return apiError("Failed to sync achievement", 500);
  }
}
