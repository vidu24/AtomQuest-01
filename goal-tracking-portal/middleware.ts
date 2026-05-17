import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

/**
 * Edge-safe middleware: must NOT import @/lib/auth (Prisma, bcrypt, Node crypto).
 * Full providers + DB live in lib/auth.ts for API routes and server components only.
 */
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
