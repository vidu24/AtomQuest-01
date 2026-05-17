import { isTeamsEnabled } from "@/lib/feature-flags";

export type TeamsPayload = {
  title: string;
  text: string;
  themeColor?: string;
};

/**
 * Sends a notification to a Microsoft Teams Incoming Webhook.
 * Requires TEAMS_WEBHOOK_URL to be set in .env
 */
export async function sendTeamsNotification({ title, text, themeColor = "0076D7" }: TeamsPayload) {
  if (!isTeamsEnabled()) {
    console.log(`[Teams Service Skipped] (Feature Disabled) -> Title: ${title}`);
    return;
  }

  const webhookUrl = process.env.TEAMS_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error("[Teams Service Error] TEAMS_WEBHOOK_URL is not configured.");
    return;
  }

  try {
    const payload = {
      "@type": "MessageCard",
      "@context": "http://schema.org/extensions",
      themeColor,
      summary: title,
      sections: [
        {
          activityTitle: title,
          activitySubtitle: "AtomQuest Goal Tracking Portal",
          text,
        },
      ],
    };

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Teams API responded with ${res.status}`);
    }

    console.log(`[Teams Service] Sent notification: ${title}`);
  } catch (error) {
    console.error(`[Teams Service Error] Failed to send notification:`, error);
  }
}

export async function notifyTeamsEscalation(submitterName: string, managerName: string, daysPending: number) {
  return sendTeamsNotification({
    title: "⚠️ Escalation Alert: Overdue Approval",
    text: `An approval request submitted by **${submitterName}** has been pending **${managerName}**'s review for ${daysPending} days.`,
    themeColor: "FF0000",
  });
}
