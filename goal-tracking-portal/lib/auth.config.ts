import type { Role } from "@prisma/client";
import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";
import {
  canAccessApi,
  canAccessRoute,
  getDashboardPathForRole,
  isAuthRoute,
  isPublicApiRoute,
  isPublicRoute,
  isApiRoute,
} from "@/lib/permissions/rbac";

export const authConfig = {
  pages: {
    signIn: "/login",
    newUser: "/register",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8,
  },
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isLoggedIn = Boolean(auth?.user);
      const method = request.method;

      if (isPublicApiRoute(pathname)) {
        return true;
      }

      if (isApiRoute(pathname)) {
        if (!isLoggedIn) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const role = auth?.user?.role;
        if (!role || !canAccessApi(role, pathname, method)) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        return true;
      }

      if (isPublicRoute(pathname)) {
        if (isLoggedIn && isAuthRoute(pathname) && auth?.user?.role) {
          return NextResponse.redirect(
            new URL(getDashboardPathForRole(auth.user.role), request.nextUrl),
          );
        }
        return true;
      }

      if (!isLoggedIn) {
        const loginUrl = new URL("/login", request.nextUrl);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
      }

      const role = auth?.user?.role;
      if (!role || !canAccessRoute(role, pathname)) {
        return NextResponse.redirect(
          new URL(getDashboardPathForRole(role ?? "EMPLOYEE"), request.nextUrl),
        );
      }

      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id && token.role) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
      }
      return session;
    },
  },
  providers: [],
  trustHost: true,
} satisfies NextAuthConfig;
