import { redirect } from "next/navigation";
import { Role } from "@prisma/client";

import { requireSession } from "@/lib/api-auth";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AuditLogTable } from "@/components/audit/AuditLogTable";

export default async function AdminAuditPage() {
  const { session } = await requireSession([Role.ADMIN]);
  if (!session) redirect("/login");

  return (
    <DashboardPage
      title="Audit & Governance"
      description="Enterprise-grade audit log for all critical system changes."
    >
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>System Audit Logs</CardTitle>
            <CardDescription>
              Immutable record of all creations, updates, and deletions across the portal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AuditLogTable />
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
