import {
  ApprovalStatus,
  AuditAction,
  GoalSheetStatus,
  GoalStatus,
  NotificationType,
  type Prisma,
} from "@prisma/client";
import { ConcurrencyError } from "@/lib/errors/concurrency";
import { prisma } from "@/lib/prisma";
import type { ApprovalDecisionInput, ManagerReviewSheetInput } from "@/lib/validations/approval";
import { createAuditLog } from "@/services/audit.service";
import { serializeGoalSheet } from "@/services/goal-sheet.service";

const sheetInclude = {
  cycle: true,
  user: { select: { id: true, name: true, email: true, department: true, jobTitle: true } },
  goals: { orderBy: { sortOrder: "asc" as const }, include: { sharedGoal: true } },
  approvals: {
    orderBy: { createdAt: "desc" as const },
    include: { approver: { select: { id: true, name: true, email: true } } },
  },
  reviewer: { select: { id: true, name: true, email: true } },
} satisfies Prisma.GoalSheetInclude;

export type ManagerSheetView = Prisma.GoalSheetGetPayload<{ include: typeof sheetInclude }>;

async function assertManagerOwnsSheet(managerId: string, sheetId: string) {
  const sheet = await prisma.goalSheet.findFirst({
    where: {
      id: sheetId,
      user: { managerId },
    },
    include: { user: true },
  });
  if (!sheet) throw new Error("NOT_FOUND");
  return sheet;
}

async function bumpVersion(
  tx: Prisma.TransactionClient,
  sheetId: string,
  expectedVersion: number,
) {
  const updated = await tx.goalSheet.updateMany({
    where: { id: sheetId, version: expectedVersion },
    data: { version: { increment: 1 } },
  });
  if (updated.count === 0) throw new ConcurrencyError();
}

function mapManagerGoals(goals: ManagerReviewSheetInput["goals"]) {
  return goals.map((g, index) => ({
    id: g.id,
    title: g.title,
    description: g.description,
    thrustArea: g.thrustArea,
    uomType: g.uomType,
    target: g.target,
    weightage: g.weightage,
    sharedGoalId: g.sharedGoalId ?? undefined,
    sortOrder: g.sortOrder ?? index,
    status: GoalStatus.ACTIVE,
  }));
}

export async function getManagerDashboardStats(managerId: string) {
  const [pendingCount, teamCount, approvedThisCycle, recentSubmissions] = await Promise.all([
    prisma.approvalRequest.count({
      where: { approverId: managerId, status: ApprovalStatus.PENDING },
    }),
    prisma.user.count({ where: { managerId, isActive: true } }),
    prisma.goalSheet.count({
      where: {
        status: GoalSheetStatus.APPROVED,
        reviewedById: managerId,
        approvedAt: { gte: new Date(new Date().getFullYear(), 0, 1) },
      },
    }),
    prisma.goalSheet.findMany({
      where: {
        user: { managerId },
        status: {
          in: [
            GoalSheetStatus.PENDING_APPROVAL,
            GoalSheetStatus.SUBMITTED,
            GoalSheetStatus.REVISION_REQUESTED,
          ],
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        cycle: { select: { name: true } },
      },
      orderBy: { submittedAt: "desc" },
      take: 5,
    }),
  ]);

  return { pendingCount, teamCount, approvedThisCycle, recentSubmissions };
}

export async function listPendingApprovals(managerId: string) {
  return prisma.approvalRequest.findMany({
    where: { approverId: managerId, status: ApprovalStatus.PENDING },
    include: {
      goalSheet: {
        include: {
          user: { select: { id: true, name: true, email: true, department: true } },
          cycle: { select: { id: true, name: true } },
          goals: { select: { id: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function listTeamGoalSubmissions(managerId: string) {
  return prisma.goalSheet.findMany({
    where: { user: { managerId } },
    include: {
      user: { select: { id: true, name: true, email: true, department: true } },
      cycle: { select: { name: true } },
      goals: { select: { id: true, status: true } },
      approvals: {
        where: { status: ApprovalStatus.PENDING },
        take: 1,
      },
    },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
  });
}

export async function getSheetForManagerReview(sheetId: string, managerId: string) {
  const sheet = await prisma.goalSheet.findFirst({
    where: { id: sheetId, user: { managerId } },
    include: sheetInclude,
  });
  if (!sheet) throw new Error("NOT_FOUND");
  return sheet;
}

export async function getApprovalById(approvalId: string, managerId: string) {
  const approval = await prisma.approvalRequest.findFirst({
    where: { id: approvalId, approverId: managerId },
    include: {
      goalSheet: { include: sheetInclude },
    },
  });
  if (!approval) throw new Error("NOT_FOUND");
  return approval;
}

export async function managerReviewUpdate(
  sheetId: string,
  managerId: string,
  input: ManagerReviewSheetInput,
  auditUserId: string,
) {
  const sheet = await assertManagerOwnsSheet(managerId, sheetId);
  if (
    sheet.status !== GoalSheetStatus.PENDING_APPROVAL &&
    sheet.status !== GoalSheetStatus.SUBMITTED
  ) {
    throw new Error("NOT_REVIEWABLE");
  }

  const goals = mapManagerGoals(input.goals);

  const updated = await prisma.$transaction(async (tx) => {
    await bumpVersion(tx, sheetId, input.expectedVersion);
    await tx.goal.deleteMany({ where: { goalSheetId: sheetId } });
    return tx.goalSheet.update({
      where: { id: sheetId },
      data: {
        goals: { create: goals.map(({ id: _id, ...g }) => g) },
      },
      include: sheetInclude,
    });
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.UPDATE,
    entityType: "GoalSheet",
    entityId: sheetId,
    metadata: {
      action: "manager_inline_edit",
      goalCount: input.goals.length,
      version: input.expectedVersion,
    },
  });

  return updated;
}

export async function approveGoalSheet(
  approvalId: string,
  managerId: string,
  input: ApprovalDecisionInput,
  auditUserId: string,
) {
  const approval = await getApprovalById(approvalId, managerId);
  if (approval.status !== ApprovalStatus.PENDING) throw new Error("ALREADY_DECIDED");

  const sheetId = approval.goalSheetId;
  const employeeId = approval.goalSheet.userId;

  const result = await prisma.$transaction(async (tx) => {
    await bumpVersion(tx, sheetId, input.expectedVersion);

    await tx.approvalRequest.update({
      where: { id: approvalId },
      data: {
        status: ApprovalStatus.APPROVED,
        comments: input.comments,
        decidedAt: new Date(),
      },
    });

    await tx.goal.updateMany({
      where: { goalSheetId: sheetId },
      data: { status: GoalStatus.LOCKED },
    });

    const sheet = await tx.goalSheet.update({
      where: { id: sheetId },
      data: {
        status: GoalSheetStatus.APPROVED,
        approvedAt: new Date(),
        reviewedById: managerId,
        rejectionReason: null,
      },
      include: sheetInclude,
    });

    await tx.notification.create({
      data: {
        userId: employeeId,
        type: NotificationType.APPROVAL_DECISION,
        title: "Goal sheet approved",
        body: "Your goal sheet has been approved and goals are now locked.",
        link: "/employee/goals",
        metadata: { goalSheetId: sheetId, decision: "approved" },
      },
    });

    return sheet;
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.APPROVE,
    entityType: "GoalSheet",
    entityId: sheetId,
    metadata: { approvalId, comments: input.comments },
  });

  return result;
}

export async function rejectGoalSheet(
  approvalId: string,
  managerId: string,
  input: ApprovalDecisionInput,
  auditUserId: string,
) {
  const approval = await getApprovalById(approvalId, managerId);
  if (approval.status !== ApprovalStatus.PENDING) throw new Error("ALREADY_DECIDED");
  if (!input.comments?.trim()) throw new Error("COMMENTS_REQUIRED");

  const sheetId = approval.goalSheetId;
  const employeeId = approval.goalSheet.userId;

  const result = await prisma.$transaction(async (tx) => {
    await bumpVersion(tx, sheetId, input.expectedVersion);

    await tx.approvalRequest.update({
      where: { id: approvalId },
      data: {
        status: ApprovalStatus.REJECTED,
        comments: input.comments,
        decidedAt: new Date(),
      },
    });

    const sheet = await tx.goalSheet.update({
      where: { id: sheetId },
      data: {
        status: GoalSheetStatus.REJECTED,
        rejectedAt: new Date(),
        reviewedById: managerId,
        rejectionReason: input.comments,
      },
      include: sheetInclude,
    });

    await tx.notification.create({
      data: {
        userId: employeeId,
        type: NotificationType.APPROVAL_DECISION,
        title: "Goal sheet rejected",
        body: input.comments ?? "Your goal sheet was rejected.",
        link: "/employee/goals",
        metadata: { goalSheetId: sheetId, decision: "rejected" },
      },
    });

    return sheet;
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.REJECT,
    entityType: "GoalSheet",
    entityId: sheetId,
    metadata: { approvalId, comments: input.comments },
  });

  return result;
}

export async function requestGoalSheetRevision(
  approvalId: string,
  managerId: string,
  input: { expectedVersion: number; comments: string },
  auditUserId: string,
) {
  const approval = await getApprovalById(approvalId, managerId);
  if (approval.status !== ApprovalStatus.PENDING) throw new Error("ALREADY_DECIDED");

  const sheetId = approval.goalSheetId;
  const employeeId = approval.goalSheet.userId;

  const result = await prisma.$transaction(async (tx) => {
    await bumpVersion(tx, sheetId, input.expectedVersion);

    await tx.approvalRequest.update({
      where: { id: approvalId },
      data: {
        status: ApprovalStatus.REJECTED,
        comments: input.comments,
        decidedAt: new Date(),
      },
    });

    await tx.goal.updateMany({
      where: { goalSheetId: sheetId, status: GoalStatus.LOCKED },
      data: { status: GoalStatus.DRAFT },
    });

    const sheet = await tx.goalSheet.update({
      where: { id: sheetId },
      data: {
        status: GoalSheetStatus.REVISION_REQUESTED,
        rejectionReason: input.comments,
        reviewedById: managerId,
      },
      include: sheetInclude,
    });

    await tx.approvalRequest.create({
      data: {
        goalSheetId: sheetId,
        approverId: managerId,
        status: ApprovalStatus.CANCELLED,
        sequence: approval.sequence + 1,
        comments: "Superseded by revision request",
        decidedAt: new Date(),
      },
    });

    await tx.notification.create({
      data: {
        userId: employeeId,
        type: NotificationType.GOAL_SHEET_STATUS,
        title: "Revision requested",
        body: input.comments,
        link: "/employee/goals",
        metadata: { goalSheetId: sheetId, decision: "revision" },
      },
    });

    return sheet;
  });

  await createAuditLog({
    userId: auditUserId,
    action: AuditAction.REVISION,
    entityType: "GoalSheet",
    entityId: sheetId,
    metadata: { approvalId, comments: input.comments },
  });

  return result;
}

export async function getGoalSheetTimeline(goalSheetId: string, managerId: string) {
  await assertManagerOwnsSheet(managerId, goalSheetId);

  const [audits, approvals, comments] = await Promise.all([
    prisma.auditLog.findMany({
      where: { entityType: "GoalSheet", entityId: goalSheetId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.approvalRequest.findMany({
      where: { goalSheetId },
      include: { approver: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.comment.findMany({
      where: { goalSheetId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  type TimelineEvent = {
    id: string;
    type: "audit" | "approval" | "comment";
    action: string;
    title: string;
    description?: string;
    actor?: string;
    createdAt: Date;
  };

  const events: TimelineEvent[] = [
    ...audits.map((a) => ({
      id: a.id,
      type: "audit" as const,
      action: a.action,
      title: `${a.action} · ${a.entityType}`,
      description:
        a.metadata && typeof a.metadata === "object"
          ? JSON.stringify(a.metadata)
          : undefined,
      actor: a.user?.name ?? a.user?.email ?? "System",
      createdAt: a.createdAt,
    })),
    ...approvals.map((a) => ({
      id: a.id,
      type: "approval" as const,
      action: a.status,
      title: `Approval ${a.status.toLowerCase()}`,
      description: a.comments ?? undefined,
      actor: a.approver.name ?? a.approver.email,
      createdAt: a.decidedAt ?? a.createdAt,
    })),
    ...comments.map((c) => ({
      id: c.id,
      type: "comment" as const,
      action: "COMMENT",
      title: "Comment added",
      description: c.body,
      actor: c.user.name ?? c.user.email,
      createdAt: c.createdAt,
    })),
  ];

  events.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return events;
}
