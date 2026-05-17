import { NextResponse } from "next/server";
import { runEscalationEngine } from "@/services/escalation.service";
import { sendQuarterlyCheckInReminders } from "@/services/reminder.service";

/**
 * Cron Job Endpoint
 * Triggered by Vercel Cron or a custom external cron scheduler.
 * MUST send an Authorization header matching CRON_SECRET to execute.
 */
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    
    // In production, enforce secret validation
    if (process.env.NODE_ENV === "production") {
      const cronSecret = process.env.CRON_SECRET;
      if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    // 1. Run Escalation Engine for overdue approvals
    const escalationResults = await runEscalationEngine();

    const checkInReminders = await sendQuarterlyCheckInReminders();

    return NextResponse.json({
      success: true,
      message: "Cron jobs executed successfully",
      data: {
        escalationResults,
        checkInReminders,
      },
    });
  } catch (error: unknown) {
    console.error("[Cron Job Failed]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
