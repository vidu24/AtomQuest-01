import { auth } from "@/lib/auth";
import { apiError } from "@/lib/api";
import type { Role } from "@prisma/client";

export async function requireSession(allowedRoles?: Role[]) {
  const session = await auth();

  if (!session?.user?.id) {
    return { error: apiError("Unauthorized", 401), session: null };
  }

  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return { error: apiError("Forbidden", 403), session: null };
  }

  return { error: null, session };
}
