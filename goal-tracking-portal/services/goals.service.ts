import { prisma } from "@/lib/prisma";
import { AuditAction, GoalStatus } from "@prisma/client";

export type UpdateGoalPayload = {
  title?: string;
  description?: string;
  target?: string;
  weightage?: number;
};

export async function updateActiveGoal(
  goalId: string,
  data: UpdateGoalPayload,
  auditContext: { userId: string; ipAddress?: string; userAgent?: string }
) {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: { goalSheet: true },
  });

  if (!goal) {
    throw new Error("Goal not found");
  }

  if (goal.status !== GoalStatus.ACTIVE && goal.status !== GoalStatus.LOCKED) {
    throw new Error("Only active or locked goals can be edited via this endpoint");
  }

  const oldValues: Record<string, any> = {};
  const newValues: Record<string, any> = {};

  if (data.title && data.title !== goal.title) {
    oldValues.title = goal.title;
    newValues.title = data.title;
  }
  if (data.description && data.description !== goal.description) {
    oldValues.description = goal.description;
    newValues.description = data.description;
  }
  if (data.target && data.target !== goal.target) {
    oldValues.target = goal.target;
    newValues.target = data.target;
  }
  if (data.weightage !== undefined && data.weightage !== Number(goal.weightage)) {
    oldValues.weightage = Number(goal.weightage);
    newValues.weightage = data.weightage;
  }

  // If no changes, do nothing
  if (Object.keys(newValues).length === 0) {
    return goal;
  }

  // Run in a transaction to ensure audit log is created atomically
  return prisma.$transaction(async (tx) => {
    const updatedGoal = await tx.goal.update({
      where: { id: goalId },
      data: {
        title: newValues.title,
        description: newValues.description,
        target: newValues.target,
        weightage: newValues.weightage,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: auditContext.userId,
        action: AuditAction.UPDATE,
        entityType: "Goal",
        entityId: goalId,
        metadata: {
          oldValues,
          newValues,
        },
        ipAddress: auditContext.ipAddress,
        userAgent: auditContext.userAgent,
      },
    });

    return updatedGoal;
  });
}
