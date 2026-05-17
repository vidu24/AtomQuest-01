import { prisma } from "@/lib/prisma";
// Removing CheckInStatus import as it evaluates to undefined in Next.js Server Components with Turbopack

export interface AnalyticsFilters {
  cycleId?: string;
  department?: string;
  year?: number;
}

/**
 * Gets overall organization progress (average achievement percent)
 */
export async function getOrganizationProgress(filters?: AnalyticsFilters) {
  // To get the latest progress, we'll find the average of achievementPercent
  // from SUBMITTED or REVIEWED check-ins in the given cycle/year.
  const result = await prisma.checkInGoalEntry.aggregate({
    _avg: {
      achievementPercent: true,
    },
    where: {
      checkIn: {
        status: { in: ["SUBMITTED", "REVIEWED"] },
        year: filters?.year,
        goalSheet: {
          ...(filters?.cycleId ? { cycleId: filters.cycleId } : {}),
          user: {
            ...(filters?.department ? { department: filters.department } : {}),
          },
        },
      },
    },
  });

  return result._avg.achievementPercent || 0;
}

/**
 * Gets quarter-over-quarter analytics for line charts
 */
export async function getQoQAnalytics(filters?: AnalyticsFilters) {
  // Aggregate average achievement per quarter
  const quarters = [1, 2, 3, 4];
  const data = [];

  for (const q of quarters) {
    const result = await prisma.checkInGoalEntry.aggregate({
      _avg: { achievementPercent: true },
      where: {
        checkIn: {
          quarter: q,
          status: { in: ["SUBMITTED", "REVIEWED"] },
          year: filters?.year,
          goalSheet: {
            ...(filters?.cycleId ? { cycleId: filters.cycleId } : {}),
            user: { ...(filters?.department ? { department: filters.department } : {}) },
          },
        },
      },
    });

    data.push({
      quarter: `Q${q}`,
      achievement: Number(result._avg.achievementPercent || 0).toFixed(1),
    });
  }

  return data;
}

/**
 * Gets goal distribution by Thrust Area for pie charts
 */
export async function getGoalDistribution(filters?: AnalyticsFilters) {
  const result = await prisma.goal.groupBy({
    by: ["thrustArea"],
    _count: {
      id: true,
    },
    where: {
      goalSheet: {
        ...(filters?.cycleId ? { cycleId: filters.cycleId } : {}),
        user: { ...(filters?.department ? { department: filters.department } : {}) },
      },
    },
  });

  return result.map((r) => ({
    name: r.thrustArea,
    value: r._count.id,
  }));
}

/**
 * Manager Effectiveness: Average team achievement grouped by manager
 */
export async function getManagerEffectiveness(filters?: AnalyticsFilters) {
  // Prisma groupBy on relations is limited, so we might need a raw query or multiple queries.
  // Instead, let's fetch managers and their team's average.
  
  // Get all users who have direct reports and their direct reports' check-ins
  const managers = await prisma.user.findMany({
    where: {
      directReports: {
        some: {}, // has at least one report
      },
    },
    select: {
      id: true,
      name: true,
      directReports: {
        select: {
          id: true,
          checkInsSubmitted: {
            where: {
              status: { in: ["SUBMITTED", "REVIEWED"] },
              ...(filters?.year ? { year: filters.year } : {}),
              ...(filters?.cycleId ? { goalSheet: { cycleId: filters.cycleId } } : {}),
            },
            select: {
              entries: {
                select: { achievementPercent: true },
              },
            },
          },
        },
      },
    },
  });

  const data = managers.map((manager) => {
    let totalPercent = 0;
    let entryCount = 0;

    manager.directReports.forEach((report) => {
      report.checkInsSubmitted.forEach((checkIn) => {
        checkIn.entries.forEach((entry) => {
          if (entry.achievementPercent != null) {
            totalPercent += Number(entry.achievementPercent);
            entryCount++;
          }
        });
      });
    });

    return {
      managerName: manager.name || "Unknown",
      averageAchievement: entryCount > 0 ? (totalPercent / entryCount).toFixed(1) : 0,
    };
  });

  // Sort by highest achievement
  return data.sort((a, b) => Number(b.averageAchievement) - Number(a.averageAchievement));
}

/**
 * Get Team Progress for a specific manager
 */
export async function getTeamProgress(managerId: string, filters?: AnalyticsFilters) {
  try {
    const reports = await prisma.user.findMany({
    where: { managerId },
    select: {
      id: true,
      name: true,
      checkInsSubmitted: {
        where: {
          status: { in: ["SUBMITTED", "REVIEWED"] },
          ...(filters?.year ? { year: filters.year } : {}),
          ...(filters?.cycleId ? { goalSheet: { cycleId: filters.cycleId } } : {}),
        },
        select: {
          entries: {
            select: { achievementPercent: true },
          },
        },
      },
    },
  });

  return reports.map((report) => {
    let total = 0;
    let count = 0;
    report.checkInsSubmitted.forEach((c) => {
      c.entries.forEach((e) => {
        if (e.achievementPercent != null) {
          total += Number(e.achievementPercent);
          count++;
        }
      });
    });

    return {
      employeeName: report.name || "Unknown",
      achievement: count > 0 ? (total / count).toFixed(1) : 0,
    };
  });
  } catch (e: any) {
    console.error(">>> PRISMA GET TEAM PROGRESS ERROR <<<");
    console.error("Code:", e.code);
    console.error("Meta:", e.meta);
    console.error("Message:", e.message);
    throw e;
  }
}

/**
 * Department Heatmap Analytics
 */
export async function getDepartmentHeatmapData(filters?: AnalyticsFilters) {
  // Aggregate average achievement by department
  const users = await prisma.user.findMany({
    where: {
      department: { not: null },
    },
    select: {
      department: true,
      checkInsSubmitted: {
        where: {
          status: { in: ["SUBMITTED", "REVIEWED"] },
          ...(filters?.year ? { year: filters.year } : {}),
          ...(filters?.cycleId ? { goalSheet: { cycleId: filters.cycleId } } : {}),
        },
        select: {
          entries: {
            select: { achievementPercent: true },
          },
        },
      },
    },
  });

  const deptStats: Record<string, { total: number; count: number }> = {};

  users.forEach((user) => {
    const dept = user.department!;
    if (!deptStats[dept]) deptStats[dept] = { total: 0, count: 0 };

    user.checkInsSubmitted.forEach((c) => {
      c.entries.forEach((e) => {
        if (e.achievementPercent != null) {
          deptStats[dept].total += Number(e.achievementPercent);
          deptStats[dept].count++;
        }
      });
    });
  });

  return Object.keys(deptStats).map((dept) => ({
    department: dept,
    achievement: deptStats[dept].count > 0 
      ? Number((deptStats[dept].total / deptStats[dept].count).toFixed(1)) 
      : 0,
  }));
}

/**
 * Phase 9 Analytics Enhancements
 * Time-series performance metrics for advanced enterprise tracking.
 */
export async function getHistoricalPerformance(department?: string) {
  const result = await prisma.checkInGoalEntry.groupBy({
    by: ['createdAt'],
    _avg: { achievementPercent: true },
    where: {
      checkIn: {
        status: { in: ['SUBMITTED', 'REVIEWED'] },
        goalSheet: {
          user: department ? { department } : undefined
        }
      }
    },
    orderBy: { createdAt: 'asc' }
  });

  return result.map(r => ({
    date: r.createdAt.toISOString().split('T')[0],
    achievement: Number(r._avg.achievementPercent || 0).toFixed(1)
  }));
}
