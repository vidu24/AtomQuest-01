import type { Role } from "@prisma/client";
import { ROLE_DASHBOARD_PATH, ROLE_ROUTE_PREFIX } from "@/constants/routes";

export function getDashboardPathForRole(role: Role): string {
  return ROLE_DASHBOARD_PATH[role];
}

export function getRolePrefix(role: Role): string {
  return ROLE_ROUTE_PREFIX[role];
}

export function canAccessRoute(role: Role, pathname: string): boolean {
  if (pathname.startsWith("/admin")) {
    if (pathname.startsWith("/admin/shared-goals") && role === "MANAGER") {
      return true;
    }
    return role === "ADMIN";
  }

  if (pathname.startsWith("/manager")) {
    return role === "MANAGER" || role === "ADMIN";
  }

  if (pathname.startsWith("/employee")) {
    return role === "EMPLOYEE" || role === "MANAGER" || role === "ADMIN";
  }

  return true;
}

export function canAccessApi(role: Role, pathname: string, method: string): boolean {
  if (pathname.startsWith("/api/goals")) {
    if (method === "GET" || method === "POST" || method === "PATCH") {
      return role === "EMPLOYEE" || role === "MANAGER" || role === "ADMIN";
    }
  }

  if (pathname.startsWith("/api/approvals") || pathname.startsWith("/api/manager")) {
    return role === "MANAGER" || role === "ADMIN";
  }

  if (pathname.startsWith("/api/shared-goals")) {
    if (method === "GET") {
      return role === "EMPLOYEE" || role === "MANAGER" || role === "ADMIN";
    }
    if (pathname.includes("/achievement") && method === "POST") {
      return role === "EMPLOYEE" || role === "MANAGER" || role === "ADMIN";
    }
    return role === "MANAGER" || role === "ADMIN";
  }

  if (pathname.includes("/review") || pathname.includes("/timeline")) {
    return role === "MANAGER" || role === "ADMIN";
  }

  if (pathname.startsWith("/api/admin") || pathname.startsWith("/api/users")) {
    return role === "ADMIN";
  }

  if (pathname.startsWith("/api/audit") || pathname.startsWith("/api/reports")) {
    return role === "ADMIN" || role === "MANAGER";
  }

  if (pathname.startsWith("/api/checkins")) {
    if (method === "GET" || method === "POST") {
      return role === "EMPLOYEE" || role === "MANAGER" || role === "ADMIN";
    }
    if (pathname.includes("/review") || pathname.includes("/submit")) {
      return role === "EMPLOYEE" || role === "MANAGER" || role === "ADMIN";
    }
  }

  if (pathname.startsWith("/api/cycles")) {
    return role === "ADMIN";
  }

  if (pathname.startsWith("/api/cron")) {
    return role === "ADMIN";
  }

  return true;
}

export function isAuthRoute(pathname: string): boolean {
  return pathname === "/login" || pathname === "/register";
}

export function isPublicRoute(pathname: string): boolean {
  return pathname === "/" || isAuthRoute(pathname);
}

export function isApiRoute(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

export function isPublicApiRoute(pathname: string): boolean {
  return pathname.startsWith("/api/auth");
}
