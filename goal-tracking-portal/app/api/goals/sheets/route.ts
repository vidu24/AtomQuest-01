import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { saveGoalSheetSchema } from "@/lib/validations/goal-sheet";
import {
  createGoalSheet,
  getCurrentGoalSheet,
  listGoalSheets,
  serializeGoalSheet,
} from "@/services/goal-sheet.service";

export async function GET(request: Request) {
  const { error, session } = await requireSession([
    Role.EMPLOYEE,
    Role.MANAGER,
    Role.ADMIN,
  ]);
  if (error || !session) return error;

  const { searchParams } = new URL(request.url);
  const current = searchParams.get("current") === "true";
  const cycleId = searchParams.get("cycleId") ?? undefined;

  if (current) {
    const sheet = await getCurrentGoalSheet(session.user.id, cycleId);
    return apiSuccess(sheet ? serializeGoalSheet(sheet) : null);
  }

  const sheets = await listGoalSheets(session.user.id);
  return apiSuccess(sheets.map(serializeGoalSheet));
}

export async function POST(request: Request) {
  const { error, session } = await requireSession([Role.EMPLOYEE]);
  if (error || !session) return error;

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
    const sheet = await createGoalSheet(
      session.user.id,
      parsed.data,
      session.user.id,
    );
    return apiSuccess(serializeGoalSheet(sheet), 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    if (message === "SHEET_EXISTS") {
      return apiError("A goal sheet already exists for this cycle", 409);
    }
    if (message === "NO_ACTIVE_CYCLE") {
      return apiError("No active goal cycle configured", 400);
    }
    return apiError("Failed to create goal sheet", 500);
  }
}
