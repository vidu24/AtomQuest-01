import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { reviewCheckInSchema } from "@/lib/validations/checkin";
import { reviewCheckIn } from "@/services/checkin.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error, session } = await requireSession([Role.MANAGER]);
  if (error || !session) return error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body");
  }

  const parsed = reviewCheckInSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Validation failed", 422);
  }

  try {
    const checkIn = await reviewCheckIn(
      id,
      session.user.id,
      parsed.data.comments
    );
    return apiSuccess(checkIn);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    if (message === "NOT_FOUND") return apiError("Check-in not found", 404);
    if (message === "UNAUTHORIZED") return apiError("Unauthorized", 403);
    return apiError("Failed to review check-in", 500);
  }
}
