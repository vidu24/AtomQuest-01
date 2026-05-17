import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { bulkAssignSchema } from "@/lib/validations/shared-goal";
import { bulkAssignSharedGoal, serializeSharedGoal } from "@/services/shared-goal.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = bulkAssignSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
  }

  try {
    const goal = await bulkAssignSharedGoal(id, parsed.data, session.user.id);
    if (!goal) return apiError("Shared goal not found", 404);
    return apiSuccess(serializeSharedGoal(goal));
  } catch {
    return apiError("Failed to assign shared goal", 500);
  }
}
