import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { listPendingApprovals } from "@/services/approval.service";

export async function GET() {
  const { error, session } = await requireSession([Role.MANAGER, Role.ADMIN]);
  if (error || !session) return error;

  try {
    const approvals = await listPendingApprovals(session.user.id);
    return apiSuccess(approvals);
  } catch {
    return apiError("Failed to load approvals", 500);
  }
}

export async function POST() {
  return apiError("Use /api/approvals/[id]/approve or reject endpoints", 405);
}
