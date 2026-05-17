import { CheckInStatus, GoalSheetStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCalendarQuarter, getCalendarYear } from "@/lib/checkins/quarter-utils";

export async function getEmployeeDashboardStats(userId: string) {
  const quarter = getCalendarQuarter();
  const year = getCalendarYear();

  const [goalSheet, checkIns, notifications] = await Promise.all([
    prisma.goalSheet.findFirst({
      where: { userId, cycle: { isActive: true } },
      include: {
        cycle: true,
        goals: { select: { id: true, status: true, achievementPercent: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.checkIn.findMany({
      where: { userId, year },
      select: { quarter: true, status: true, submittedAt: true },
    }),
    prisma.notification.findMany({
      where: { userId, read: false },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const currentQuarterCheckIn = checkIns.find((c) => c.quarter === quarter);
  const reviewedCount = checkIns.filter((c) => c.status === CheckInStatus.REVIEWED).length;

  let avgAchievement = 0;
  if (goalSheet?.goals.length) {
    const withPercent = goalSheet.goals.filter((g) => g.achievementPercent != null);
    if (withPercent.length) {
      avgAchievement =
        withPercent.reduce((s, g) => s + Number(g.achievementPercent), 0) / withPercent.length;
    }
  }

  return {
    goalSheet: goalSheet
      ? {
          id: goalSheet.id,
          status: goalSheet.status,
          goalCount: goalSheet.goals.length,
          cycleName: goalSheet.cycle.name,
        }
      : null,
    quarter,
    year,
    currentQuarterStatus: currentQuarterCheckIn?.status ?? null,
    checkInsSubmitted: checkIns.filter(
      (c) => c.status === CheckInStatus.SUBMITTED || c.status === CheckInStatus.REVIEWED
    ).length,
    checkInsReviewed: reviewedCount,
    avgAchievement,
    notifications,
    needsGoalSheet:
      !goalSheet ||
      goalSheet.status === GoalSheetStatus.DRAFT ||
      goalSheet.status === GoalSheetStatus.REVISION_REQUESTED,
  };
}
