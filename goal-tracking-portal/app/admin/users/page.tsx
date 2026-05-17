import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireSession } from "@/lib/api-auth";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { UsersManager } from "@/components/admin/users-manager";

export const metadata = { title: "Users" };

export default async function AdminUsersPage() {
  const { session } = await requireSession([Role.ADMIN]);
  if (!session) redirect("/login");

  return (
    <DashboardPage
      title="Users"
      description="Manage users, roles, and reporting lines"
    >
      <UsersManager />
    </DashboardPage>
  );
}
