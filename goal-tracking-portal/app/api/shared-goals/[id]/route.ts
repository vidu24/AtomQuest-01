import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { isConcurrencyError } from "@/lib/errors/concurrency";
import { updateSharedGoalSchema } from "@/lib/validations/shared-goal";
import {
  getSharedGoalById,
  serializeSharedGoal,
  updateSharedGoal,
} from "@/services/shared-goal.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { error } = await requireSession([Role.MANAGER, Role.ADMIN, Role.EMPLOYEE]);
  if (error) return error;

  const { id } = await context.params;
  const goal = await getSharedGoalById(id);
  if (!goal) return apiError("Shared goal not found", 404);
  return apiSuccess(serializeSharedGoal(goal));
}

export async function PATCH(request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateSharedGoalSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
  }

  try {
    const goal = await updateSharedGoal(id, parsed.data, session.user.id);
    return apiSuccess(serializeSharedGoal(goal));
  } catch (e) {
    if (isConcurrencyError(e)) {
      return apiError("Shared goal was updated elsewhere. Refresh and retry.", 409);
    }
    if (e instanceof Error && e.message === "NOT_FOUND") {
      return apiError("Shared goal not found", 404);
    }
    return apiError("Failed to update shared goal", 500);
  }
}
