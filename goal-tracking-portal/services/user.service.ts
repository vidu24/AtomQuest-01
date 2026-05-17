import { Role, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function listUsers(filters?: { role?: Role; department?: string }) {
  const where: Prisma.UserWhereInput = {};
  if (filters?.role) where.role = filters.role;
  if (filters?.department) where.department = filters.department;

  return prisma.user.findMany({
    where,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      department: true,
      jobTitle: true,
      isActive: true,
      createdAt: true,
      manager: { select: { id: true, name: true, email: true } },
      _count: { select: { directReports: true, goalSheets: true } },
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
}

export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      department: true,
      jobTitle: true,
      image: true,
      isActive: true,
      createdAt: true,
      manager: { select: { id: true, name: true, email: true, jobTitle: true } },
      directReports: {
        select: { id: true, name: true, email: true, jobTitle: true },
        take: 20,
      },
      goalSheets: {
        take: 5,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          status: true,
          updatedAt: true,
          cycle: { select: { name: true, year: true } },
        },
      },
    },
  });
}

export async function updateUser(
  userId: string,
  data: { role?: Role; isActive?: boolean; managerId?: string | null }
) {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      managerId: true,
    },
  });
}

export async function getAdminDashboardStats() {
  const [userCount, activeCycle, pendingApprovals, orgProgress, checkInCount] =
    await Promise.all([
      prisma.user.count({ where: { isActive: true } }),
      prisma.goalCycle.findFirst({ where: { isActive: true } }),
      prisma.approvalRequest.count({ where: { status: "PENDING" } }),
      prisma.checkInGoalEntry.aggregate({
        _avg: { achievementPercent: true },
        where: {
          checkIn: { status: { in: ["SUBMITTED", "REVIEWED"] } },
        },
      }),
      prisma.checkIn.count({
        where: { status: { in: ["SUBMITTED", "REVIEWED"] } },
      }),
    ]);

  return {
    userCount,
    activeCycle,
    pendingApprovals,
    orgProgress: Number(orgProgress._avg.achievementPercent ?? 0),
    checkInCount,
  };
}
