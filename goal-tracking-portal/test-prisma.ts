import { prisma } from "./lib/prisma";

async function main() {
  try {
    await prisma.user.findMany({
      where: {},
      select: {
        id: true,
      },
    });
    console.log("Success!");
  } catch (e: any) {
    console.error("Prisma error:");
    console.error(e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
