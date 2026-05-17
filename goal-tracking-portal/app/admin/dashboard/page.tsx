import Link from "next/link";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { Users, RefreshCw, BarChart3, Shield } from "lucide-react";

import { requireSession } from "@/lib/api-auth";
import { getAdminDashboardStats } from "@/services/user.service";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const { session } = await requireSession([Role.ADMIN]);
  if (!session) redirect("/login");

  const stats = await getAdminDashboardStats();

  return (
    <DashboardPage
      title="Dashboard"
      description="Organization-wide goal program overview"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Active users</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.userCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Pending approvals</CardTitle>
            <Shield className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.pendingApprovals}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Org achievement</CardTitle>
            <BarChart3 className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.orgProgress.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Check-ins submitted</CardTitle>
            <RefreshCw className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.checkInCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Active cycle</CardTitle>
          <CardDescription>Current performance period for all goal sheets</CardDescription>
        </CardHeader>
        <CardContent>
          {stats.activeCycle ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-lg">{stats.activeCycle.name}</p>
                <p className="text-sm text-muted-foreground">
                  Year {stats.activeCycle.year}
                  {stats.activeCycle.quarter ? ` · Q${stats.activeCycle.quarter}` : ""}
                </p>
              </div>
              <Badge>Active</Badge>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No active cycle. Configure one in Cycles.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Button render={<Link href="/admin/users" />}>Manage users</Button>
        <Button variant="outline" render={<Link href="/admin/cycles" />}>
          Goal cycles
        </Button>
        <Button variant="outline" render={<Link href="/admin/reports" />}>
          Reports
        </Button>
        <Button variant="outline" render={<Link href="/admin/audit" />}>
          Audit logs
        </Button>
      </div>
    </DashboardPage>
  );
}
