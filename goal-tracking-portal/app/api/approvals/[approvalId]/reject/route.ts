import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { isConcurrencyError } from "@/lib/errors/concurrency";
import { approvalDecisionSchema } from "@/lib/validations/approval";
import { rejectGoalSheet } from "@/services/approval.service";
import { serializeGoalSheet } from "@/services/goal-sheet.service";

type RouteContext = { params: Promise<{ approvalId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const { approvalId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = approvalDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
  }

  try {
    const sheet = await rejectGoalSheet(
      approvalId,
      session.user.id,
      parsed.data,
      session.user.id,
    );
    return apiSuccess(serializeGoalSheet(sheet as Parameters<typeof serializeGoalSheet>[0]));
  } catch (e) {
    if (isConcurrencyError(e)) {
      return apiError("Goal sheet was updated by someone else. Please refresh.", 409);
    }
    const msg = e instanceof Error ? e.message : "";
    if (msg === "NOT_FOUND") return apiError("Approval not found", 404);
    if (msg === "ALREADY_DECIDED") return apiError("Approval already processed", 400);
    if (msg === "COMMENTS_REQUIRED") return apiError("Rejection reason is required", 422);
    return apiError("Failed to reject", 500);
  }
}
