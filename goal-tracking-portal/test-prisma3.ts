import "dotenv/config";
import { prisma } from "./lib/prisma";

async function main() {
  try {
    const managerId = undefined; // simulate session.user.id missing?
    const res = await prisma.user.findMany({
      where: { managerId },
      select: { id: true }
    });
    console.log("Success with undefined!", res.length);
  } catch (e: any) {
    console.log("Error details:");
    console.dir(e, { depth: null });
    console.error(e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
