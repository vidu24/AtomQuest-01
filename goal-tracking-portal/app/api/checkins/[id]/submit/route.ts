import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { submitCheckIn } from "@/services/checkin.service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error, session } = await requireSession([Role.EMPLOYEE]);
  if (error || !session) return error;

  try {
    const checkIn = await submitCheckIn(id, session.user.id);
    return apiSuccess(checkIn);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    if (message === "NOT_FOUND") return apiError("Check-in not found", 404);
    if (message === "UNAUTHORIZED") return apiError("Unauthorized", 403);
    if (message === "INVALID_STATUS") return apiError("Check-in is not in a submittable state", 400);
    if (message === "QUARTER_LOCKED") return apiError("This quarter is not open for check-ins", 403);
    if (message === "INCOMPLETE_ENTRIES") return apiError("All goals must have actual values before submit", 422);
    return apiError("Failed to submit check-in", 500);
  }
}
