import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { getGoalSheetTimeline } from "@/services/approval.service";

type RouteContext = { params: Promise<{ sheetId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const { sheetId } = await context.params;

  try {
    const events = await getGoalSheetTimeline(sheetId, session.user.id);
    return apiSuccess(events);
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") {
      return apiError("Goal sheet not found", 404);
    }
    return apiError("Failed to load timeline", 500);
  }
}
