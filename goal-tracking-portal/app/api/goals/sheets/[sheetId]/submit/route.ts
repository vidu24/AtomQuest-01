import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { submitGoalSheetSchema } from "@/lib/validations/goal-sheet";
import { serializeGoalSheet, submitGoalSheet } from "@/services/goal-sheet.service";

type RouteContext = { params: Promise<{ sheetId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.EMPLOYEE]);
  if (error || !session) return error;

  const { sheetId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body");
  }

  const parsed = submitGoalSheetSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Validation failed", 422);
  }

  try {
    const sheet = await submitGoalSheet(
      sheetId,
      session.user.id,
      parsed.data,
      session.user.id,
    );
    return apiSuccess(serializeGoalSheet(sheet));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    if (message === "NOT_FOUND") return apiError("Goal sheet not found", 404);
    if (message === "NOT_SUBMITTABLE") {
      return apiError("Goal sheet cannot be submitted in its current status", 400);
    }
    if (message === "NO_MANAGER") {
      return apiError("No manager assigned to your profile. Contact HR.", 400);
    }
    return apiError("Failed to submit goal sheet", 500);
  }
}
