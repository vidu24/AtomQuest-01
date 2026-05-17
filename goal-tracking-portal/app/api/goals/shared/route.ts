import { apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { getActiveCycle } from "@/services/goal-sheet.service";

export async function GET() {
  const { error, session } = await requireSession();
  if (error || !session) return error;

  const cycle = await getActiveCycle();
  if (!cycle) {
    return apiSuccess([]);
  }

  const sharedGoals = await prisma.sharedGoal.findMany({
    where: {
      cycleId: cycle.id,
      isActive: true,
      OR: [
        { assignments: { some: { userId: session.user.id } } },
        { assignments: { none: {} } },
      ],
    },
    orderBy: { title: "asc" },
  });

  return apiSuccess(
    sharedGoals.map((g) => ({
      ...g,
      uomType: g.uomType,
    })),
  );
}
