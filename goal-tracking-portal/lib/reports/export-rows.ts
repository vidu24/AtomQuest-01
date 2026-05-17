import { prisma } from "@/lib/prisma";

export type ExportRow = {
  cycle: string;
  year: number;
  quarter: string;
  employeeName: string;
  department: string;
  goalTitle: string;
  thrustArea: string;
  target: string;
  actual: string;
  goalStatus: string;
  achievementPercent: string;
  narrative: string;
};

export async function fetchAchievementExportRows(filters: {
  year?: number;
  cycleId?: string;
}): Promise<ExportRow[]> {
  const entries = await prisma.checkInGoalEntry.findMany({
    where: {
      checkIn: {
        year: filters.year,
        goalSheet: { cycleId: filters.cycleId },
        status: { in: ["SUBMITTED", "REVIEWED"] },
      },
    },
    include: {
      goal: true,
      checkIn: {
        include: {
          user: { select: { name: true, email: true, department: true } },
          goalSheet: { include: { cycle: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return entries.map((entry) => ({
    cycle: entry.checkIn.goalSheet.cycle.name,
    year: entry.checkIn.year,
    quarter: `Q${entry.checkIn.quarter}`,
    employeeName: entry.checkIn.user.name || "Unknown",
    department: entry.checkIn.user.department || "N/A",
    goalTitle: entry.goal.title,
    thrustArea: entry.goal.thrustArea,
    target: entry.goal.target,
    actual: entry.actualValue || "",
    goalStatus: entry.goalStatus,
    achievementPercent: entry.achievementPercent?.toString() || "0",
    narrative: entry.narrative || "",
  }));
}

export const EXPORT_HEADERS = [
  "Cycle",
  "Year",
  "Quarter",
  "Employee Name",
  "Department",
  "Goal Title",
  "Thrust Area",
  "Target",
  "Actual",
  "Goal Status",
  "Achievement Percent",
  "Narrative",
] as const;

export function rowsToCsv(rows: ExportRow[]): string {
  const lines = [
    EXPORT_HEADERS.join(","),
    ...rows.map((row) =>
      [
        row.cycle,
        row.year,
        row.quarter,
        row.employeeName,
        row.department,
        row.goalTitle,
        row.thrustArea,
        row.target,
        row.actual,
        row.goalStatus,
        row.achievementPercent,
        row.narrative,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""').replace(/\n/g, " ")}"`)
        .join(",")
    ),
  ];
  return lines.join("\n");
}
