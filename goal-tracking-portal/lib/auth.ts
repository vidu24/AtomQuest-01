import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraId from "next-auth/providers/microsoft-entra-id";
import { authConfig } from "@/lib/auth.config";
import { verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";
import { createAuditLog } from "@/services/audit.service";
import { AuditAction } from "@prisma/client";
import { isAzureADEnabled } from "@/lib/feature-flags";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const providers: any[] = [
  Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user?.passwordHash || !user.isActive) {
          return null;
        }

        const valid = await verifyPassword(parsed.data.password, user.passwordHash);
        if (!valid) {
          return null;
        }

        try {
          await createAuditLog({
            userId: user.id,
            action: AuditAction.LOGIN,
            entityType: "User",
            entityId: user.id,
          });
        } catch {
          /* audit must not block sign-in */
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          image: user.image,
        };
      },
    }),
  ];

if (isAzureADEnabled()) {
  providers.push(
    MicrosoftEntraId({
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      issuer: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/v2.0`,
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers,
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.sub) {
        try {
          await createAuditLog({
            userId: message.token.sub,
            action: AuditAction.LOGOUT,
            entityType: "User",
            entityId: message.token.sub,
          });
        } catch {
          /* audit must not block sign-out */
        }
      }
    },
  },
});
