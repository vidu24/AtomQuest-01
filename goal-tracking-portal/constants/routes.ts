import type { Role } from "@prisma/client";

export const PUBLIC_ROUTES = ["/login", "/register"] as const;

export const AUTH_ROUTES = ["/login", "/register"] as const;

export const API_AUTH_PREFIX = "/api/auth";

export const ROLE_DASHBOARD_PATH: Record<Role, string> = {
  EMPLOYEE: "/employee/dashboard",
  MANAGER: "/manager/dashboard",
  ADMIN: "/admin/dashboard",
};

export const ROLE_ROUTE_PREFIX: Record<Role, string> = {
  EMPLOYEE: "/employee",
  MANAGER: "/manager",
  ADMIN: "/admin",
};

export const DEFAULT_REDIRECT = "/login";
