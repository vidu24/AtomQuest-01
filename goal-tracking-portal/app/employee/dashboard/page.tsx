import Link from "next/link";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { Target, CalendarCheck, Bell, TrendingUp } from "lucide-react";

import { requireSession } from "@/lib/api-auth";
import { getEmployeeDashboardStats } from "@/services/employee-dashboard.service";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Dashboard" };

export default async function EmployeeDashboardPage() {
  const { session } = await requireSession([Role.EMPLOYEE, Role.MANAGER, Role.ADMIN]);
  if (!session) redirect("/login");

  const stats = await getEmployeeDashboardStats(session.user.id);

  return (
    <DashboardPage
      title="Dashboard"
      description="Your goals and progress at a glance"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Goal sheet</CardTitle>
            <Target className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {stats.goalSheet ? (
              <>
                <p className="text-2xl font-bold">{stats.goalSheet.goalCount}</p>
                <p className="text-xs text-muted-foreground mt-1">{stats.goalSheet.cycleName}</p>
                <Badge className="mt-2" variant="secondary">
                  {stats.goalSheet.status.replace(/_/g, " ")}
                </Badge>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No sheet for active cycle</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Q{stats.quarter} check-in</CardTitle>
            <CalendarCheck className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {stats.currentQuarterStatus ?? "Not started"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.checkInsReviewed} of 4 quarters reviewed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Avg achievement</CardTitle>
            <TrendingUp className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.avgAchievement.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Notifications</CardTitle>
            <Bell className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.notifications.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Unread</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
            <CardDescription>Continue your performance workflow</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button render={<Link href="/employee/goals" />}>
              {stats.needsGoalSheet ? "Create or update goals" : "View goal sheet"}
            </Button>
            <Button variant="outline" render={<Link href={`/employee/checkins/q/${stats.quarter}`} />}>
              Q{stats.quarter} check-in
            </Button>
            <Button variant="outline" render={<Link href="/employee/checkins" />}>
              All check-ins
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No new notifications.</p>
            ) : (
              stats.notifications.map((n) => (
                <div key={n.id} className="text-sm border-b pb-2 last:border-0">
                  <p className="font-medium">{n.title}</p>
                  <p className="text-muted-foreground text-xs line-clamp-2">{n.body}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
