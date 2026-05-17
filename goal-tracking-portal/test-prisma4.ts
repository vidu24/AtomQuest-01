import "dotenv/config";
import { prisma } from "./lib/prisma";

async function main() {
  try {
    const res = await prisma.user.findMany({
      where: { managerId: "test" },
      select: {
        id: true,
        checkInsSubmitted: {
          where: {
            status: { in: [undefined, undefined] as any },
          },
          select: { id: true },
        },
      },
    });
    console.log("Success!");
  } catch (e: any) {
    console.log("Error details:");
    console.dir(e, { depth: null });
    console.error(e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
