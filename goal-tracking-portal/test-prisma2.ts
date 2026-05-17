import "dotenv/config";
import { prisma } from "./lib/prisma";

async function main() {
  try {
    const res = await prisma.user.findMany({
      where: { managerId: "test-id" },
      select: {
        id: true,
        name: true,
        checkInsSubmitted: {
          where: {
            status: { in: ["SUBMITTED", "REVIEWED"] },
            year: undefined,
            goalSheet: { cycleId: undefined },
          },
          select: {
            entries: {
              select: { achievementPercent: true },
            },
          },
        },
      },
    });
    console.log("Success!", res);
  } catch (e: any) {
    console.log("Error details:");
    console.dir(e, { depth: null });
    console.error(e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
