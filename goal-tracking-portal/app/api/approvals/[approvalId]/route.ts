import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { getApprovalById } from "@/services/approval.service";
import { serializeGoalSheet } from "@/services/goal-sheet.service";

type RouteContext = { params: Promise<{ approvalId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const { approvalId } = await context.params;

  try {
    const approval = await getApprovalById(approvalId, session.user.id);
    return apiSuccess({
      ...approval,
      goalSheet: serializeGoalSheet(
        approval.goalSheet as Parameters<typeof serializeGoalSheet>[0],
      ),
    });
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") {
      return apiError("Approval not found", 404);
    }
    return apiError("Failed to load approval", 500);
  }
}
