import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { isConcurrencyError } from "@/lib/errors/concurrency";
import { managerReviewSheetSchema } from "@/lib/validations/approval";
import { managerReviewUpdate } from "@/services/approval.service";
import { serializeGoalSheet } from "@/services/goal-sheet.service";

type RouteContext = { params: Promise<{ sheetId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const { sheetId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = managerReviewSheetSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
  }

  try {
    const sheet = await managerReviewUpdate(
      sheetId,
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
    if (msg === "NOT_FOUND") return apiError("Goal sheet not found", 404);
    if (msg === "NOT_REVIEWABLE") return apiError("Sheet is not in reviewable status", 400);
    return apiError("Failed to save review changes", 500);
  }
}
