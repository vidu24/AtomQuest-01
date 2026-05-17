import { GoalSheetStatus, NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCalendarQuarter, getCalendarYear } from "@/lib/checkins/quarter-utils";
import { sendEmail } from "./email.service";
import { isEmailEnabled } from "@/lib/feature-flags";

/**
 * Reminds employees with approved goal sheets who have not submitted
 * the current quarter check-in.
 */
export async function sendQuarterlyCheckInReminders() {
  const quarter = getCalendarQuarter();
  const year = getCalendarYear();

  const approvedSheets = await prisma.goalSheet.findMany({
    where: {
      status: GoalSheetStatus.APPROVED,
      cycle: { isActive: true },
    },
    include: {
      user: { select: { id: true, email: true, name: true } },
      checkIns: {
        where: { quarter, year },
        select: { status: true },
      },
    },
  });

  let sent = 0;

  for (const sheet of approvedSheets) {
    const existing = sheet.checkIns[0];
    if (existing && existing.status !== "DRAFT") continue;

    await prisma.notification.create({
      data: {
        userId: sheet.user.id,
        type: NotificationType.CHECKIN_REMINDER,
        title: `Q${quarter} check-in reminder`,
        body: `Please submit your Q${quarter} ${year} quarterly check-in before the window closes.`,
        link: `/employee/checkins/q/${quarter}`,
        metadata: { quarter, year },
      },
    });

    if (isEmailEnabled()) {
      await sendEmail({
        to: sheet.user.email,
        subject: `Reminder: Q${quarter} ${year} Check-in Due`,
        html: `
          <h2>Quarterly Check-in Reminder</h2>
          <p>Hi ${sheet.user.name ?? "there"},</p>
          <p>Your Q${quarter} ${year} check-in is due. Log in to AtomQuest to record your achievements.</p>
          <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/employee/checkins/q/${quarter}">Open check-in</a></p>
        `,
      });
    }

    sent++;
  }

  return { remindersSent: sent, quarter, year };
}
