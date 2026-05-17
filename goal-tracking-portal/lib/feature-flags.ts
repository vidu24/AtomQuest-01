// lib/feature-flags.ts

/**
 * Enterprise Feature Flags
 * These toggle optional enterprise integrations safely.
 */

export function isEmailEnabled(): boolean {
  return process.env.ENABLE_EMAIL_NOTIFICATIONS === "true";
}

export function isTeamsEnabled(): boolean {
  return process.env.ENABLE_TEAMS_WEBHOOKS === "true";
}

export function isAzureADEnabled(): boolean {
  return process.env.ENABLE_AZURE_AD === "true";
}
