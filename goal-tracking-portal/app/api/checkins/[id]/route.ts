import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { getCheckInById } from "@/services/checkin.service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error, session } = await requireSession([
    Role.EMPLOYEE,
    Role.MANAGER,
    Role.ADMIN,
  ]);
  if (error || !session) return error;

  try {
    const checkIn = await getCheckInById(id);
    if (!checkIn) return apiError("Check-in not found", 404);

    // Basic access control
    if (
      session.user.role === Role.EMPLOYEE &&
      checkIn.userId !== session.user.id
    ) {
      return apiError("Unauthorized", 403);
    }
    
    // For MANAGER, we'd ideally check if this employee reports to them
    if (
      session.user.role === Role.MANAGER &&
      checkIn.user?.managerId !== session.user.id &&
      checkIn.userId !== session.user.id
    ) {
      return apiError("Unauthorized", 403);
    }

    return apiSuccess(checkIn);
  } catch (e) {
    return apiError("Failed to fetch check-in", 500);
  }
}
