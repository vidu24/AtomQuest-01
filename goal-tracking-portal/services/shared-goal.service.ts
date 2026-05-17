import { AuditAction, GoalSheetStatus, GoalStatus, type Prisma } from "@prisma/client";
import { ConcurrencyError } from "@/lib/errors/concurrency";
import { applySharedGoalRestrictions } from "@/lib/goals/shared-goal-rules";
import { prisma } from "@/lib/prisma";
import type {
  BulkAssignInput,
  CreateSharedGoalInput,
  UpdateSharedGoalInput,
} from "@/lib/validations/shared-goal";
import { createAuditLog } from "@/services/audit.service";
import { getActiveCycle } from "@/services/goal-sheet.service";

const sharedGoalInclude = {
  cycle: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true, email: true } },
  primaryOwner: { select: { id: true, name: true, email: true } },
  assignments: {
    include: {
      user: { select: { id: true, name: true, email: true, department: true } },
    },
  },
  _count: { select: { linkedGoals: true } },
} satisfies Prisma.SharedGoalInclude;

export async function listSharedGoals(cycleId?: string) {
  const cycle =
    cycleId != null
      ? await prisma.goalCycle.findUnique({ where: { id: cycleId } })
      : await getActiveCycle();

  return prisma.sharedGoal.findMany({
    where: cycle ? { cycleId: cycle.id } : undefined,
    include: sharedGoalInclude,
    orderBy: { createdAt: "desc" },
  });
}

export async function getSharedGoalById(id: string) {
  return prisma.sharedGoal.findUnique({
    where: { id },
    include: sharedGoalInclude,
  });
}

export async function createSharedGoal(
  creatorId: string,
  input: CreateSharedGoalInput,
  auditUserId: string,
) {
  const cycle =
    input.cycleId != null
      ? await prisma.goalCycle.findUniqueOrThrow({ where: { id: input.cycleId } })
      : await getActiveCycle();

  if (!cycle) throw new Error("NO_ACTIVE_CYCLE");

  const sharedGoal = await prisma.sharedGoal.create({
    data: {
      cycleId: cycle.id,
      title: input.title,
      description: input.description,
      thrustArea: input.thrustArea,
      uomType: input.uomType,
      target: input.target,
      department: input.department,
      primaryOwnerId: input.primaryOwnerId ?? undefined,
      createdById: creatorId,
    },
    include: sharedGoalInclude,
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.CREATE,
    entityType: "SharedGoal",
    entityId: sharedGoal.id,
    metadata: { title: input.title },
  });

  return sharedGoal;
}

export async function updateSharedGoal(
  id: string,
  input: UpdateSharedGoalInput,
  auditUserId: string,
) {
  const existing = await prisma.sharedGoal.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.sharedGoal.updateMany({
      where: { id, version: input.expectedVersion },
      data: {
        title: input.title,
        description: input.description,
        thrustArea: input.thrustArea,
        uomType: input.uomType,
        target: input.target,
        department: input.department,
        primaryOwnerId: input.primaryOwnerId,
        isActive: input.isActive,
        version: { increment: 1 },
      },
    });

    if (updated.count === 0) throw new ConcurrencyError();

    const master = await tx.sharedGoal.findUniqueOrThrow({ where: { id } });

    await tx.goal.updateMany({
      where: { sharedGoalId: id },
      data: {
        title: master.title,
        description: master.description,
        thrustArea: master.thrustArea,
        uomType: master.uomType,
        target: master.target,
      },
    });

    return tx.sharedGoal.findUniqueOrThrow({
      where: { id },
      include: sharedGoalInclude,
    });
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.UPDATE,
    entityType: "SharedGoal",
    entityId: id,
    metadata: { cascaded: true, version: input.expectedVersion },
  });

  return result;
}

export async function bulkAssignSharedGoal(
  sharedGoalId: string,
  input: BulkAssignInput,
  auditUserId: string,
) {
  const sharedGoal = await prisma.sharedGoal.findUniqueOrThrow({
    where: { id: sharedGoalId },
  });

  await prisma.$transaction(async (tx) => {
    for (const userId of input.userIds) {
      await tx.sharedGoalAssignment.upsert({
        where: { sharedGoalId_userId: { sharedGoalId, userId } },
        update: {},
        create: { sharedGoalId, userId },
      });

      const sheet = await tx.goalSheet.findFirst({
        where: {
          userId,
          cycleId: sharedGoal.cycleId,
          status: {
            in: [
              GoalSheetStatus.DRAFT,
              GoalSheetStatus.REVISION_REQUESTED,
              GoalSheetStatus.REJECTED,
            ],
          },
        },
      });

      if (!sheet) continue;

      const existingGoal = await tx.goal.findFirst({
        where: { goalSheetId: sheet.id, sharedGoalId },
      });

      if (existingGoal) {
        await tx.goal.update({
          where: { id: existingGoal.id },
          data: {
            weightage: input.defaultWeightage ?? existingGoal.weightage,
            title: sharedGoal.title,
            target: sharedGoal.target,
            description: sharedGoal.description,
            thrustArea: sharedGoal.thrustArea,
            uomType: sharedGoal.uomType,
          },
        });
      } else {
        const count = await tx.goal.count({ where: { goalSheetId: sheet.id } });
        if (count >= 8) continue;

        await tx.goal.create({
          data: {
            goalSheetId: sheet.id,
            sharedGoalId,
            title: sharedGoal.title,
            description: sharedGoal.description,
            thrustArea: sharedGoal.thrustArea,
            uomType: sharedGoal.uomType,
            target: sharedGoal.target,
            weightage: input.defaultWeightage ?? 10,
            sortOrder: count,
            status: GoalStatus.DRAFT,
          },
        });
      }
    }
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.ASSIGN,
    entityType: "SharedGoal",
    entityId: sharedGoalId,
    metadata: { userIds: input.userIds },
  });

  return getSharedGoalById(sharedGoalId);
}

export async function syncSharedGoalAchievement(
  sharedGoalId: string,
  primaryOwnerId: string,
  input: {
    expectedVersion: number;
    achievementValue: string;
    achievementPercent?: number;
  },
  auditUserId: string,
) {
  const sharedGoal = await prisma.sharedGoal.findUnique({ where: { id: sharedGoalId } });
  if (!sharedGoal) throw new Error("NOT_FOUND");
  if (sharedGoal.primaryOwnerId !== primaryOwnerId) {
    throw new Error("NOT_PRIMARY_OWNER");
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.sharedGoal.updateMany({
      where: { id: sharedGoalId, version: input.expectedVersion },
      data: {
        achievementValue: input.achievementValue,
        achievementPercent: input.achievementPercent,
        version: { increment: 1 },
      },
    });
    if (updated.count === 0) throw new ConcurrencyError();

    await tx.goal.updateMany({
      where: { sharedGoalId },
      data: {
        actualValue: input.achievementValue,
        achievementPercent: input.achievementPercent,
      },
    });

    return tx.sharedGoal.findUniqueOrThrow({
      where: { id: sharedGoalId },
      include: sharedGoalInclude,
    });
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.SYNC,
    entityType: "SharedGoal",
    entityId: sharedGoalId,
    metadata: {
      achievementValue: input.achievementValue,
      achievementPercent: input.achievementPercent,
    },
  });

  return result;
}

export async function loadSharedGoalsMap(
  sharedGoalIds: string[],
): Promise<Map<string, Prisma.SharedGoalGetPayload<object>>> {
  if (sharedGoalIds.length === 0) return new Map();
  const goals = await prisma.sharedGoal.findMany({
    where: { id: { in: sharedGoalIds } },
  });
  return new Map(goals.map((g) => [g.id, g]));
}

export async function normalizeEmployeeGoals(goals: import("@/lib/validations/goal-sheet").GoalInput[]) {
  const ids = goals
    .map((g) => g.sharedGoalId)
    .filter((id): id is string => Boolean(id));
  const map = await loadSharedGoalsMap(ids);
  return applySharedGoalRestrictions(goals, map);
}

export function serializeSharedGoal(
  goal: Prisma.SharedGoalGetPayload<{ include: typeof sharedGoalInclude }>,
) {
  return {
    ...goal,
    achievementPercent:
      goal.achievementPercent != null ? Number(goal.achievementPercent) : null,
    assignmentCount: goal._count.linkedGoals,
  };
}
