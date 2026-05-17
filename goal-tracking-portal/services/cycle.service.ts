import { prisma } from "@/lib/prisma";

export async function listGoalCycles() {
  return prisma.goalCycle.findMany({
    orderBy: [{ year: "desc" }, { quarter: "desc" }],
    include: {
      _count: { select: { goalSheets: true, sharedGoals: true } },
    },
  });
}

export async function createGoalCycle(data: {
  name: string;
  year: number;
  quarter?: number | null;
  startDate: Date;
  endDate: Date;
  setActive?: boolean;
}) {
  return prisma.$transaction(async (tx) => {
    if (data.setActive) {
      await tx.goalCycle.updateMany({ data: { isActive: false } });
    }

    return tx.goalCycle.create({
      data: {
        name: data.name,
        year: data.year,
        quarter: data.quarter ?? null,
        startDate: data.startDate,
        endDate: data.endDate,
        isActive: data.setActive ?? false,
      },
    });
  });
}

export async function setActiveGoalCycle(cycleId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.goalCycle.updateMany({ data: { isActive: false } });
    return tx.goalCycle.update({
      where: { id: cycleId },
      data: { isActive: true },
    });
  });
}
