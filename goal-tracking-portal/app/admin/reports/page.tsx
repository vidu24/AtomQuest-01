import { redirect } from "next/navigation";
import { Role } from "@prisma/client";

import { requireSession } from "@/lib/api-auth";
import { 
  getOrganizationProgress,
  getQoQAnalytics,
  getGoalDistribution,
  getManagerEffectiveness,
  getDepartmentHeatmapData,
} from "@/services/analytics.service";

import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ExportButton } from "@/components/reports/ExportButton";

import { BarChartAnalytics } from "@/components/charts/BarChartAnalytics";
import { LineChartAnalytics } from "@/components/charts/LineChartAnalytics";
import { PieChartAnalytics } from "@/components/charts/PieChartAnalytics";
import { HeatmapAnalytics } from "@/components/charts/HeatmapAnalytics";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: { year?: string; cycleId?: string; department?: string };
}) {
  const { session } = await requireSession([Role.ADMIN]);
  if (!session) redirect("/login");

  const filters = {
    year: searchParams.year ? parseInt(searchParams.year) : new Date().getFullYear(),
    cycleId: searchParams.cycleId,
    department: searchParams.department,
  };

  // Fetch all analytics data server-side
  const [
    orgProgress,
    qoqData,
    goalDistribution,
    managerData,
    heatmapData,
  ] = await Promise.all([
    getOrganizationProgress(filters),
    getQoQAnalytics(filters),
    getGoalDistribution(filters),
    getManagerEffectiveness(filters),
    getDepartmentHeatmapData(filters),
  ]);

  return (
    <DashboardPage
      title="Reporting & Analytics"
      description="Organization-wide completion dashboards and performance analytics."
    >
      <div className="flex justify-end mb-6">
        <ExportButton />
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card className="lg:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Overall Organization Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-5xl font-bold text-primary">
              {Number(orgProgress).toFixed(1)}%
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Average achievement across all active goals for the selected period.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>QoQ Growth Analytics</CardTitle>
            <CardDescription>Average achievement percentage quarter over quarter.</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChartAnalytics data={qoqData.map(d => ({ name: d.quarter, value: Number(d.achievement) }))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Goal Distribution</CardTitle>
            <CardDescription>Number of goals distributed by Thrust Area.</CardDescription>
          </CardHeader>
          <CardContent>
            <PieChartAnalytics data={goalDistribution} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Manager Effectiveness</CardTitle>
            <CardDescription>Average team achievement by manager.</CardDescription>
          </CardHeader>
          <CardContent>
            <BarChartAnalytics 
              data={managerData.map(d => ({ name: d.managerName, value: Number(d.averageAchievement) })).slice(0, 10)} 
              fillColor="hsl(var(--chart-2))"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Department Heatmap</CardTitle>
            <CardDescription>Performance concentration by department.</CardDescription>
          </CardHeader>
          <CardContent>
            <HeatmapAnalytics data={heatmapData} />
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
