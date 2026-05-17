import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireSession } from "@/lib/api-auth";
import { getCurrentGoalSheet } from "@/services/goal-sheet.service";
import { listCheckIns } from "@/services/checkin.service";
import {
  getCalendarYear,
  isQuarterEditable,
} from "@/lib/checkins/quarter-utils";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { CheckInForm } from "@/components/checkins/CheckInForm";

export default async function QuarterCheckInPage({
  params,
}: {
  params: Promise<{ quarter: string }>;
}) {
  const { session } = await requireSession([Role.EMPLOYEE]);
  if (!session) redirect("/login");

  const { quarter: quarterParam } = await params;
  const quarter = parseInt(quarterParam, 10);
  if (isNaN(quarter) || quarter < 1 || quarter > 4) {
    redirect("/employee/checkins");
  }

  const year = getCalendarYear();

  const goalSheet = await getCurrentGoalSheet(session.user.id);
  if (!goalSheet) {
    redirect("/employee/checkins");
  }

  const checkIns = await listCheckIns(session.user.id);
  const currentCheckIn = checkIns.find((c) => c.quarter === quarter && c.year === year);

  if (!currentCheckIn && !isQuarterEditable(quarter, year)) {
    redirect("/employee/checkins");
  }

  let existingData = undefined;
  if (currentCheckIn) {
    existingData = {
      id: currentCheckIn.id,
      status: currentCheckIn.status,
      entries: currentCheckIn.entries.map((e) => ({
        goalId: e.goalId,
        actualValue: e.actualValue,
        goalStatus: e.goalStatus,
        narrative: e.narrative,
        achievementPercent: e.achievementPercent ? Number(e.achievementPercent) : null,
      })),
    };
  }

  return (
    <DashboardPage
      title={`Q${quarter} Check-in`}
      description="Update your goal progress and add narratives for your manager."
    >
      <CheckInForm
        goalSheet={goalSheet}
        quarter={quarter}
        year={year}
        existingData={existingData}
      />
    </DashboardPage>
  );
}
