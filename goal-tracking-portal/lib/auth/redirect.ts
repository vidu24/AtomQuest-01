import type { Role } from "@prisma/client";
import { getDashboardPathForRole, canAccessRoute } from "@/lib/permissions/rbac";

/** Safe post-login path for the signed-in role (avoids wrong-role callbackUrl errors). */
export function getPostLoginRedirect(role: Role, callbackUrl?: string | null): string {
  const fallback = getDashboardPathForRole(role);

  if (!callbackUrl || callbackUrl === "/" || callbackUrl === "/login" || callbackUrl === "/register") {
    return fallback;
  }

  try {
    const pathname = callbackUrl.startsWith("http")
      ? new URL(callbackUrl).pathname
      : callbackUrl.split("?")[0];

    if (canAccessRoute(role, pathname)) {
      return callbackUrl.startsWith("http") ? pathname : callbackUrl;
    }
  } catch {
    /* invalid URL */
  }

  return fallback;
}
