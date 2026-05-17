import { Role } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { listUsers, updateUser } from "@/services/user.service";
import { z } from "zod";

const updateUserSchema = z.object({
  userId: z.string().cuid(),
  role: z.nativeEnum(Role).optional(),
  isActive: z.boolean().optional(),
  managerId: z.string().cuid().nullable().optional(),
});

export async function GET(request: Request) {
  const { error, session } = await requireSession([Role.ADMIN]);
  if (error || !session) return error;

  const { searchParams } = new URL(request.url);
  const roleParam = searchParams.get("role");
  const role =
    roleParam && Object.values(Role).includes(roleParam as Role)
      ? (roleParam as Role)
      : undefined;

  const users = await listUsers({
    role,
    department: searchParams.get("department") ?? undefined,
  });
  return apiSuccess(users);
}

export async function PATCH(request: Request) {
  const { error, session } = await requireSession([Role.ADMIN]);
  if (error || !session) return error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON", 400);
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Validation failed", 422);
  }

  const { userId, ...data } = parsed.data;
  if (userId === session.user.id && data.isActive === false) {
    return apiError("Cannot deactivate your own account", 400);
  }

  const updated = await updateUser(userId, data);
  return apiSuccess(updated);
}
