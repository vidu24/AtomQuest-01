import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { setActiveGoalCycle } from "@/services/cycle.service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error, session } = await requireSession([Role.ADMIN]);
  if (error || !session) return error;

  try {
    const cycle = await setActiveGoalCycle(id);
    return apiSuccess(cycle);
  } catch {
    return apiError("Cycle not found", 404);
  }
}
