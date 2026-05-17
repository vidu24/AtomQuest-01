import { redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { Role } from "@prisma/client";

import { requireSession } from "@/lib/api-auth";
import { getCurrentGoalSheet } from "@/services/goal-sheet.service";
import { listCheckIns } from "@/services/checkin.service";
import {
  getCalendarYear,
  getQuarterWindowState,
  QUARTER_LABELS,
} from "@/lib/checkins/quarter-utils";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckInHistory } from "@/components/checkins/CheckInHistory";

export default async function EmployeeCheckInsPage() {
  const { session } = await requireSession([Role.EMPLOYEE]);
  if (!session) redirect("/login");

  const goalSheet = await getCurrentGoalSheet(session.user.id);

  if (!goalSheet) {
    return (
      <DashboardPage title="Quarterly Check-ins" description="Log your progress every quarter.">
        <div className="p-8 text-center bg-muted/20 border rounded-lg">
          <h2 className="text-xl font-semibold mb-2">No Active Goal Sheet</h2>
          <p className="text-muted-foreground mb-4">
            You need an active goal sheet to submit quarterly check-ins.
          </p>
          <Button render={<Link href="/employee/goals" />}>Go to Goals</Button>
        </div>
      </DashboardPage>
    );
  }

  const checkIns = await listCheckIns(session.user.id);
  const quarters = [1, 2, 3, 4] as const;
  const year = getCalendarYear();

  return (
    <DashboardPage
      title="Quarterly Check-ins"
      description="Track your goal progress throughout the year."
    >
      <div className="grid gap-6 md:grid-cols-2 mb-10">
        {quarters.map((q) => {
          const checkIn = checkIns.find((c) => c.quarter === q && c.year === year);
          const window = getQuarterWindowState(q, year);
          const isLocked = window === "locked";
          const isActive = window === "active";

          return (
            <Card key={`q${q}`} className={isActive ? "border-primary shadow-sm" : ""}>
              <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="text-lg">Quarter {q}</CardTitle>
                  <CardDescription>{QUARTER_LABELS[q]}</CardDescription>
                </div>
                {checkIn?.status && (
                  <Badge variant={checkIn.status === "REVIEWED" ? "default" : "secondary"}>
                    {checkIn.status}
                  </Badge>
                )}
                {!checkIn && isLocked && (
                  <Badge variant="outline" className="text-muted-foreground">
                    Locked
                  </Badge>
                )}
                {!checkIn && !isLocked && (
                  <Badge variant="outline" className="text-primary border-primary">
                    Open
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {checkIn?.submittedAt ? (
                    <p className="text-sm text-muted-foreground">
                      Submitted on {format(new Date(checkIn.submittedAt), "MMM d, yyyy")}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {isLocked
                        ? "This check-in window is not yet open."
                        : "You have not submitted a check-in for this quarter yet."}
                    </p>
                  )}

                  <div className="pt-2">
                    {isLocked && !checkIn ? (
                      <Button variant="secondary" disabled className="w-full">
                        Locked
                      </Button>
                    ) : (
                      <Button
                        render={<Link href={`/employee/checkins/q/${q}`} className="w-full" />}
                        variant={isActive || checkIn ? "default" : "secondary"}
                        className="w-full"
                      >
                        {checkIn?.status === "REVIEWED" || checkIn?.status === "SUBMITTED"
                          ? "View Check-in"
                          : "Update Progress"}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <section>
        <h2 className="text-xl font-semibold mb-4">Check-in History & Timeline</h2>
        <CheckInHistory checkIns={checkIns} />
      </section>
    </DashboardPage>
  );
}
