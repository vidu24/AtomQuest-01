/**
 * Quarterly check-in window rules (BRD Phase 5).
 * - Future calendar quarters are locked until their window opens.
 * - Current and past quarters in the active year are editable (draft only).
 */

export function getCalendarQuarter(date: Date = new Date()): number {
  return Math.floor(date.getMonth() / 3) + 1;
}

export function getCalendarYear(date: Date = new Date()): number {
  return date.getFullYear();
}

export type QuarterWindowState = "locked" | "open" | "active";

export function getQuarterWindowState(
  quarter: number,
  year: number,
  referenceDate: Date = new Date(),
): QuarterWindowState {
  const currentQ = getCalendarQuarter(referenceDate);
  const currentYear = getCalendarYear(referenceDate);

  if (year > currentYear) return "locked";
  if (year < currentYear) return "open";
  if (quarter > currentQ) return "locked";
  if (quarter === currentQ) return "active";
  return "open";
}

export function isQuarterEditable(
  quarter: number,
  year: number,
  referenceDate: Date = new Date(),
): boolean {
  return getQuarterWindowState(quarter, year, referenceDate) !== "locked";
}

export const QUARTER_LABELS: Record<number, string> = {
  1: "Jan – Mar",
  2: "Apr – Jun",
  3: "Jul – Sep",
  4: "Oct – Dec",
};
