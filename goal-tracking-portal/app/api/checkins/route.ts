import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { saveCheckInSchema } from "@/lib/validations/checkin";
import { createOrUpdateCheckIn, listCheckIns } from "@/services/checkin.service";

export async function GET(request: Request) {
  const { error, session } = await requireSession([Role.EMPLOYEE]);
  if (error || !session) return error;

  try {
    const checkIns = await listCheckIns(session.user.id);
    return apiSuccess(checkIns);
  } catch (e) {
    return apiError("Failed to fetch check-ins", 500);
  }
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

  const parsed = saveCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Validation failed", 422);
  }

  try {
    const checkIn = await createOrUpdateCheckIn(session.user.id, parsed.data);
    return apiSuccess(checkIn, 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    if (message === "UNAUTHORIZED") return apiError("Unauthorized", 403);
    if (message === "GOAL_SHEET_NOT_FOUND") return apiError("Goal sheet not found", 404);
    if (message === "QUARTER_LOCKED") return apiError("This quarter is not open for check-ins", 403);
    if (message === "NOT_EDITABLE") return apiError("Submitted check-ins cannot be edited", 409);
    return apiError("Failed to save check-in", 500);
  }
}
