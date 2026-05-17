import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireSession } from "@/lib/api-auth";
import { getTeamProgress } from "@/services/analytics.service";

import { DashboardPage } from "@/components/layouts/dashboard-page";
import { ManagerDashboard } from "@/components/manager/manager-dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChartAnalytics } from "@/components/charts/BarChartAnalytics";

export const metadata: Metadata = {
  title: "Manager Dashboard",
};

export default async function ManagerDashboardPage() {
  const { session } = await requireSession([Role.MANAGER]);
  if (!session) redirect("/login");

  // Fetch Team Progress
  const teamProgress = await getTeamProgress(session.user.id);

  return (
    <DashboardPage
      title="Manager Dashboard"
      description="Team submissions, pending approvals, and cycle overview"
    >
      <div className="space-y-6">
        <ManagerDashboard />
        
        <Card>
          <CardHeader>
            <CardTitle>Team Progress</CardTitle>
            <CardDescription>Average goal achievement percentage for your direct reports.</CardDescription>
          </CardHeader>
          <CardContent>
            {teamProgress.length > 0 ? (
              <BarChartAnalytics 
                data={teamProgress.map(d => ({ name: d.employeeName, value: Number(d.achievement) }))} 
                fillColor="hsl(var(--chart-3))"
              />
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No team progress data available.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
