import { Role } from "@prisma/client";
import { apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { listTeamGoalSubmissions } from "@/services/approval.service";

export async function GET() {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const team = await listTeamGoalSubmissions(session.user.id);
  return apiSuccess(team);
}
