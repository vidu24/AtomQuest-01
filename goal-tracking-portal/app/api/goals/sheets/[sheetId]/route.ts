import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { saveGoalSheetSchema } from "@/lib/validations/goal-sheet";
import {
  getGoalSheetById,
  serializeGoalSheet,
  updateGoalSheetDraft,
} from "@/services/goal-sheet.service";

type RouteContext = { params: Promise<{ sheetId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { error, session } = await requireSession([
    Role.EMPLOYEE,
    Role.MANAGER,
    Role.ADMIN,
  ]);
  if (error || !session) return error;

  const { sheetId } = await context.params;
  const sheet = await getGoalSheetById(sheetId, session.user.id);

  if (!sheet) {
    return apiError("Goal sheet not found", 404);
  }

  return apiSuccess(serializeGoalSheet(sheet));
}

export async function PATCH(request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.EMPLOYEE]);
  if (error || !session) return error;

  const { sheetId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body");
  }

  const parsed = saveGoalSheetSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Validation failed", 422);
  }

  try {
    const sheet = await updateGoalSheetDraft(
      sheetId,
      session.user.id,
      parsed.data,
      session.user.id,
    );
    return apiSuccess(serializeGoalSheet(sheet));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    if (message === "NOT_FOUND") return apiError("Goal sheet not found", 404);
    if (message === "NOT_EDITABLE") {
      return apiError("Goal sheet cannot be edited in its current status", 400);
    }
    return apiError("Failed to save goal sheet", 500);
  }
}
