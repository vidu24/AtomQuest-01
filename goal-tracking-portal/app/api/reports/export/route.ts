import { Role } from "@prisma/client";
import { requireSession } from "@/lib/api-auth";
import {
  EXPORT_HEADERS,
  fetchAchievementExportRows,
  rowsToCsv,
} from "@/lib/reports/export-rows";

export async function GET(request: Request) {
  const { error, session } = await requireSession([Role.ADMIN, Role.MANAGER]);
  if (error || !session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const year = searchParams.get("year") ? parseInt(searchParams.get("year")!) : undefined;
  const cycleId = searchParams.get("cycleId") ?? undefined;
  const format = searchParams.get("format") ?? "csv";

  try {
    const rows = await fetchAchievementExportRows({ year, cycleId });
    const dateStamp = new Date().toISOString().split("T")[0];

    if (format === "xlsx") {
      const XLSX = await import("xlsx");
      const worksheet = XLSX.utils.json_to_sheet(
        rows.map((row) => ({
          [EXPORT_HEADERS[0]]: row.cycle,
          [EXPORT_HEADERS[1]]: row.year,
          [EXPORT_HEADERS[2]]: row.quarter,
          [EXPORT_HEADERS[3]]: row.employeeName,
          [EXPORT_HEADERS[4]]: row.department,
          [EXPORT_HEADERS[5]]: row.goalTitle,
          [EXPORT_HEADERS[6]]: row.thrustArea,
          [EXPORT_HEADERS[7]]: row.target,
          [EXPORT_HEADERS[8]]: row.actual,
          [EXPORT_HEADERS[9]]: row.goalStatus,
          [EXPORT_HEADERS[10]]: row.achievementPercent,
          [EXPORT_HEADERS[11]]: row.narrative,
        }))
      );
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Achievements");
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

      return new Response(buffer, {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="goal_achievements_${dateStamp}.xlsx"`,
        },
      });
    }

    const csvContent = rowsToCsv(rows);
    return new Response(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="goal_achievements_${dateStamp}.csv"`,
      },
    });
  } catch (e) {
    console.error("Export Error:", e);
    return new Response("Failed to generate export", { status: 500 });
  }
}
