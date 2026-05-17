import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireSession } from "@/lib/api-auth";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { CyclesManager } from "@/components/admin/cycles-manager";

export const metadata = { title: "Goal Cycles" };

export default async function AdminCyclesPage() {
  const { session } = await requireSession([Role.ADMIN]);
  if (!session) redirect("/login");

  return (
    <DashboardPage
      title="Cycles"
      description="Configure goal cycles and review periods"
    >
      <CyclesManager />
    </DashboardPage>
  );
}
