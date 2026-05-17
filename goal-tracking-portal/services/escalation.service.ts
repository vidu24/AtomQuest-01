import { prisma } from "@/lib/prisma";
import { ApprovalStatus } from "@prisma/client";
import { sendEscalationEmail } from "./email.service";
import { notifyTeamsEscalation } from "./teams.service";
import { differenceInDays } from "date-fns";

const ESCALATION_THRESHOLD_DAYS = 7;

export async function runEscalationEngine() {
  console.log("[Escalation Engine] Starting scan for stale approvals...");

  const staleApprovals = await prisma.approvalRequest.findMany({
    where: {
      status: ApprovalStatus.PENDING,
      // Find approvals older than the threshold
      createdAt: {
        lte: new Date(Date.now() - ESCALATION_THRESHOLD_DAYS * 24 * 60 * 60 * 1000),
      },
    },
    include: {
      approver: true,
      goalSheet: {
        include: {
          user: true,
        },
      },
    },
  });

  if (staleApprovals.length === 0) {
    console.log("[Escalation Engine] No stale approvals found.");
    return { escalationsProcessed: 0 };
  }

  console.log(`[Escalation Engine] Found ${staleApprovals.length} stale approvals. Dispatching notifications...`);

  let count = 0;
  for (const approval of staleApprovals) {
    const daysPending = differenceInDays(new Date(), new Date(approval.createdAt));
    const submitterName = approval.goalSheet.user.name || approval.goalSheet.user.email;
    const managerName = approval.approver.name || approval.approver.email;
    const approverEmail = approval.approver.email;

    // Send targeted email to the approver
    await sendEscalationEmail(approverEmail, submitterName, daysPending);

    // Blast to Teams channel for visibility
    await notifyTeamsEscalation(submitterName, managerName, daysPending);
    
    count++;
  }

  console.log(`[Escalation Engine] Successfully processed ${count} escalations.`);
  return { escalationsProcessed: count };
}
