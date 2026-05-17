import { Role } from "@prisma/client";
import { apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { getManagerDashboardStats } from "@/services/approval.service";

export async function GET() {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  const stats = await getManagerDashboardStats(session.user.id);
  return apiSuccess(stats);
}
