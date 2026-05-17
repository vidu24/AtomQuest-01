import nodemailer from "nodemailer";
import { isEmailEnabled } from "@/lib/feature-flags";

// Note: To use this service, configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in .env
let transporter: nodemailer.Transporter | null = null;

if (isEmailEnabled()) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export type EmailPayload = {
  to: string;
  subject: string;
  html: string;
};

export async function sendEmail({ to, subject, html }: EmailPayload) {
  if (!isEmailEnabled() || !transporter) {
    console.log(`[Email Service Skipped] (Feature Disabled) -> To: ${to}, Subject: ${subject}`);
    return;
  }

  try {
    const info = await transporter.sendMail({
      from: `"AtomQuest Goals" <${process.env.SMTP_FROM || "no-reply@atomquest.com"}>`,
      to,
      subject,
      html,
    });
    console.log(`[Email Service] Sent email to ${to}: ${info.messageId}`);
  } catch (error) {
    console.error(`[Email Service Error] Failed to send email to ${to}:`, error);
  }
}

export async function sendApprovalRequestEmail(to: string, submitterName: string, cycleName: string) {
  const html = `
    <h2>Goal Sheet Approval Request</h2>
    <p><strong>${submitterName}</strong> has submitted their goal sheet for the <strong>${cycleName}</strong> cycle.</p>
    <p>Please log in to the portal to review and approve their goals.</p>
    <br/>
    <p>Best regards,<br/>AtomQuest System</p>
  `;
  return sendEmail({ to, subject: `Action Required: Goal Sheet Approval for ${submitterName}`, html });
}

export async function sendEscalationEmail(to: string, submitterName: string, daysPending: number) {
  const html = `
    <h2>Action Overdue: Goal Sheet Escalation</h2>
    <p>The goal sheet submitted by <strong>${submitterName}</strong> has been pending your approval for <strong>${daysPending}</strong> days.</p>
    <p>Please log in immediately to review and action this submission.</p>
    <br/>
    <p>Best regards,<br/>AtomQuest System</p>
  `;
  return sendEmail({ to, subject: `ESCALATION: Overdue Goal Sheet Approval`, html });
}
