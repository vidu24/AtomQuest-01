import {
  ApprovalStatus,
  AuditAction,
  GoalSheetStatus,
  GoalStatus,
  NotificationType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { GoalInput, SaveGoalSheetInput } from "@/lib/validations/goal-sheet";
import { createAuditLog } from "@/services/audit.service";
import { normalizeEmployeeGoals } from "@/services/shared-goal.service";
import { sendApprovalRequestEmail } from "@/services/email.service";

const goalSheetInclude = {
  cycle: true,
  goals: {
    orderBy: { sortOrder: "asc" as const },
    include: { sharedGoal: { select: { id: true, title: true, primaryOwnerId: true } } },
  },
  approvals: {
    orderBy: { sequence: "asc" as const },
    include: { approver: { select: { id: true, name: true, email: true } } },
  },
  reviewer: { select: { id: true, name: true, email: true } },
} satisfies Prisma.GoalSheetInclude;

export type GoalSheetWithRelations = Prisma.GoalSheetGetPayload<{
  include: typeof goalSheetInclude;
}>;

export async function getActiveCycle() {
  return prisma.goalCycle.findFirst({
    where: { isActive: true },
    orderBy: { startDate: "desc" },
  });
}

export async function getGoalSheetById(id: string, userId: string) {
  return prisma.goalSheet.findFirst({
    where: { id, userId },
    include: goalSheetInclude,
  });
}

export async function getCurrentGoalSheet(userId: string, cycleId?: string) {
  const cycle =
    cycleId != null
      ? await prisma.goalCycle.findUnique({ where: { id: cycleId } })
      : await getActiveCycle();

  if (!cycle) return null;

  return prisma.goalSheet.findUnique({
    where: {
      userId_cycleId: { userId, cycleId: cycle.id },
    },
    include: goalSheetInclude,
  });
}

export async function listGoalSheets(userId: string) {
  return prisma.goalSheet.findMany({
    where: { userId },
    include: goalSheetInclude,
    orderBy: { updatedAt: "desc" },
  });
}

function mapGoalsToCreate(goals: GoalInput[]) {
  return goals.map((goal, index) => ({
    title: goal.title,
    description: goal.description,
    thrustArea: goal.thrustArea,
    uomType: goal.uomType,
    target: goal.target,
    weightage: goal.weightage,
    sharedGoalId: goal.sharedGoalId ?? undefined,
    sortOrder: goal.sortOrder ?? index,
    status: GoalStatus.DRAFT,
  }));
}

export async function createGoalSheet(
  userId: string,
  input: SaveGoalSheetInput,
  auditUserId: string,
) {
  const cycle =
    input.cycleId != null
      ? await prisma.goalCycle.findUniqueOrThrow({ where: { id: input.cycleId } })
      : await getActiveCycle();

  if (!cycle) {
    throw new Error("NO_ACTIVE_CYCLE");
  }

  const existing = await prisma.goalSheet.findUnique({
    where: { userId_cycleId: { userId, cycleId: cycle.id } },
  });

  if (existing) {
    throw new Error("SHEET_EXISTS");
  }

  const normalizedGoals = await normalizeEmployeeGoals(input.goals);

  const sheet = await prisma.goalSheet.create({
    data: {
      userId,
      cycleId: cycle.id,
      status: GoalSheetStatus.DRAFT,
      goals: { create: mapGoalsToCreate(normalizedGoals) },
    },
    include: goalSheetInclude,
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.CREATE,
    entityType: "GoalSheet",
    entityId: sheet.id,
    metadata: { goalCount: input.goals.length },
  });

  return sheet;
}

export async function updateGoalSheetDraft(
  sheetId: string,
  userId: string,
  input: SaveGoalSheetInput,
  auditUserId: string,
) {
  const sheet = await prisma.goalSheet.findFirst({
    where: { id: sheetId, userId },
  });

  if (!sheet) throw new Error("NOT_FOUND");
  if (
    sheet.status !== GoalSheetStatus.DRAFT &&
    sheet.status !== GoalSheetStatus.REVISION_REQUESTED &&
    sheet.status !== GoalSheetStatus.REJECTED
  ) {
    throw new Error("NOT_EDITABLE");
  }

  const normalizedGoals = await normalizeEmployeeGoals(input.goals);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.goal.deleteMany({ where: { goalSheetId: sheetId } });
    return tx.goalSheet.update({
      where: { id: sheetId },
      data: {
        status: GoalSheetStatus.DRAFT,
        rejectionReason: null,
        version: { increment: 1 },
        goals: { create: mapGoalsToCreate(normalizedGoals) },
      },
      include: goalSheetInclude,
    });
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.UPDATE,
    entityType: "GoalSheet",
    entityId: sheetId,
    metadata: { goalCount: input.goals.length, action: "draft_save" },
  });

  return updated;
}

export async function submitGoalSheet(
  sheetId: string,
  userId: string,
  input: SaveGoalSheetInput,
  auditUserId: string,
) {
  const employee = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { managerId: true, name: true },
  });

  if (!employee.managerId) {
    throw new Error("NO_MANAGER");
  }

  const sheet = await prisma.goalSheet.findFirst({
    where: { id: sheetId, userId },
  });

  if (!sheet) throw new Error("NOT_FOUND");
  if (
    sheet.status !== GoalSheetStatus.DRAFT &&
    sheet.status !== GoalSheetStatus.REVISION_REQUESTED &&
    sheet.status !== GoalSheetStatus.REJECTED
  ) {
    throw new Error("NOT_SUBMITTABLE");
  }

  const normalizedGoals = await normalizeEmployeeGoals(input.goals);

  const result = await prisma.$transaction(async (tx) => {
    await tx.goal.deleteMany({ where: { goalSheetId: sheetId } });
    const updatedSheet = await tx.goalSheet.update({
      where: { id: sheetId },
      data: {
        status: GoalSheetStatus.PENDING_APPROVAL,
        submittedAt: new Date(),
        rejectionReason: null,
        version: { increment: 1 },
        goals: {
          create: mapGoalsToCreate(normalizedGoals).map((g) => ({
            ...g,
            status: GoalStatus.ACTIVE,
          })),
        },
      },
      include: goalSheetInclude,
    });

    await tx.approvalRequest.create({
      data: {
        goalSheetId: sheetId,
        approverId: employee.managerId!,
        status: ApprovalStatus.PENDING,
        sequence: 1,
      },
    });

    await tx.notification.create({
      data: {
        userId: employee.managerId!,
        type: NotificationType.APPROVAL_REQUEST,
        title: "Goal sheet pending approval",
        body: `${employee.name ?? "An employee"} submitted a goal sheet for your review.`,
        link: `/manager/approvals`,
        metadata: { goalSheetId: sheetId },
      },
    });

    return updatedSheet;
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.SUBMIT,
    entityType: "GoalSheet",
    entityId: sheetId,
    metadata: { goalCount: input.goals.length },
  });

  const manager = await prisma.user.findUnique({
    where: { id: employee.managerId! },
    select: { email: true },
  });
  if (manager?.email) {
    await sendApprovalRequestEmail(
      manager.email,
      employee.name ?? "An employee",
      result.cycle.name,
    );
  }

  return result;
}

export function serializeGoalSheet(sheet: GoalSheetWithRelations) {
  return {
    ...sheet,
    goals: sheet.goals.map((g) => ({
      ...g,
      weightage: Number(g.weightage),
      achievementPercent:
        g.achievementPercent != null ? Number(g.achievementPercent) : null,
      isSharedLinked: Boolean(g.sharedGoalId),
      isLocked: g.status === GoalStatus.LOCKED,
    })),
  };
}

export function isSheetEditable(status: GoalSheetStatus): boolean {
  return (
    status === GoalSheetStatus.DRAFT ||
    status === GoalSheetStatus.REVISION_REQUESTED ||
    status === GoalSheetStatus.REJECTED
  );
}
