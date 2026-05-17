import { prisma } from "@/lib/prisma";
import { CheckInStatus } from "@prisma/client";
import { SaveCheckInInput } from "@/lib/validations/checkin";
import { calculateProgress } from "@/lib/calculations/progress";
import { isQuarterEditable } from "@/lib/checkins/quarter-utils";

export async function createOrUpdateCheckIn(
  userId: string,
  data: SaveCheckInInput
) {
  if (!isQuarterEditable(data.quarter, data.year)) {
    throw new Error("QUARTER_LOCKED");
  }

  let checkIn = await prisma.checkIn.findUnique({
    where: {
      goalSheetId_quarter_year: {
        goalSheetId: data.goalSheetId,
        quarter: data.quarter,
        year: data.year,
      },
    },
    include: { entries: true },
  });

  const goalSheet = await prisma.goalSheet.findUnique({
    where: { id: data.goalSheetId },
    include: { goals: true },
  });

  if (!goalSheet) throw new Error("GOAL_SHEET_NOT_FOUND");
  if (goalSheet.userId !== userId) throw new Error("UNAUTHORIZED");

  if (checkIn && checkIn.status !== CheckInStatus.DRAFT) {
    throw new Error("NOT_EDITABLE");
  }

  if (!checkIn) {
    checkIn = await prisma.checkIn.create({
      data: {
        userId,
        goalSheetId: data.goalSheetId,
        quarter: data.quarter,
        year: data.year,
        status: CheckInStatus.DRAFT,
      },
      include: { entries: true },
    });
  }

  for (const entry of data.entries) {
    const goal = goalSheet.goals.find((g) => g.id === entry.goalId);
    if (!goal) continue;

    const progress = calculateProgress(
      goal.target,
      entry.actualValue,
      goal.trackingType
    );

    await prisma.checkInGoalEntry.upsert({
      where: {
        checkInId_goalId: {
          checkInId: checkIn.id,
          goalId: entry.goalId,
        },
      },
      update: {
        actualValue: entry.actualValue,
        goalStatus: entry.goalStatus,
        narrative: entry.narrative,
        achievementPercent: progress,
      },
      create: {
        checkInId: checkIn.id,
        goalId: entry.goalId,
        actualValue: entry.actualValue,
        goalStatus: entry.goalStatus,
        narrative: entry.narrative,
        achievementPercent: progress,
      },
    });
  }

  return await getCheckInById(checkIn.id);
}

export async function getCheckInById(id: string) {
  return prisma.checkIn.findUnique({
    where: { id },
    include: {
      user: true,
      entries: {
        include: { goal: true },
      },
      comments: {
        include: { user: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function submitCheckIn(id: string, userId: string) {
  const checkIn = await prisma.checkIn.findUnique({
    where: { id },
    include: { entries: true },
  });
  if (!checkIn) throw new Error("NOT_FOUND");
  if (checkIn.userId !== userId) throw new Error("UNAUTHORIZED");
  if (checkIn.status !== CheckInStatus.DRAFT) throw new Error("INVALID_STATUS");
  if (!isQuarterEditable(checkIn.quarter, checkIn.year)) {
    throw new Error("QUARTER_LOCKED");
  }

  const incomplete = checkIn.entries.some(
    (e) => !e.actualValue || e.actualValue.trim().length === 0
  );
  if (incomplete || checkIn.entries.length === 0) {
    throw new Error("INCOMPLETE_ENTRIES");
  }

  return prisma.checkIn.update({
    where: { id },
    data: {
      status: CheckInStatus.SUBMITTED,
      submittedAt: new Date(),
    },
  });
}

export async function reviewCheckIn(
  id: string,
  managerId: string,
  commentBody: string
) {
  const checkIn = await prisma.checkIn.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!checkIn) throw new Error("NOT_FOUND");
  if (checkIn.user.managerId !== managerId) throw new Error("UNAUTHORIZED");

  await prisma.comment.create({
    data: {
      body: commentBody,
      userId: managerId,
      checkInId: id,
    },
  });

  return prisma.checkIn.update({
    where: { id },
    data: {
      status: CheckInStatus.REVIEWED,
      reviewedById: managerId,
      reviewedAt: new Date(),
    },
  });
}

export async function listCheckIns(userId: string) {
  return prisma.checkIn.findMany({
    where: { userId },
    include: {
      entries: { include: { goal: true } },
      comments: { include: { user: true }, orderBy: { createdAt: "asc" } },
      reviewer: { select: { name: true, email: true } },
    },
    orderBy: [{ year: "desc" }, { quarter: "desc" }],
  });
}

export async function listPendingReviews(managerId: string) {
  return prisma.checkIn.findMany({
    where: {
      status: CheckInStatus.SUBMITTED,
      user: { managerId },
    },
    include: {
      user: true,
      goalSheet: true,
    },
    orderBy: { submittedAt: "asc" },
  });
}
