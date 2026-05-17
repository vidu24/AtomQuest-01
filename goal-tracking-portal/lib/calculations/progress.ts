import { TrackingType } from "@prisma/client";

/**
 * Normalizes a percentage value to be between 0 and a maximum cap.
 * @param percent The raw percentage
 * @param cap The maximum allowed percentage (e.g., 100 or 120)
 * @returns A normalized percentage (0 to cap)
 */
export function normalizePercentage(percent: number, cap: number = 100): number {
  if (isNaN(percent) || !isFinite(percent)) return 0;
  if (percent < 0) return 0;
  if (percent > cap) return cap;
  return percent;
}

/**
 * Parses numeric strings safely.
 */
function safeParseFloat(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return value;
  const parsed = parseFloat(value.toString().replace(/,/g, ""));
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Calculates progress percentage based on tracking type.
 * @param target The goal target value
 * @param actual The actual achieved value
 * @param trackingType The tracking rule (MAXIMIZE, MINIMIZE, ZERO_BASED, TIMELINE)
 * @param cap Maximum percentage cap
 * @returns A number between 0 and cap (default 100)
 */
export function calculateProgress(
  target: string | number,
  actual: string | number,
  trackingType: TrackingType,
  cap: number = 100
): number {
  const targetNum = safeParseFloat(target);
  const actualNum = safeParseFloat(actual);

  let rawPercent = 0;

  switch (trackingType) {
    case TrackingType.MAXIMIZE:
      // Higher is better. Formula: Actual / Target
      if (targetNum === 0) {
        // If target is 0, any positive achievement could be considered 100%
        rawPercent = actualNum >= 0 ? 100 : 0;
      } else {
        rawPercent = (actualNum / targetNum) * 100;
      }
      break;

    case TrackingType.MINIMIZE:
      // Lower is better. Formula: Target / Actual
      if (actualNum === 0) {
        // If we achieved 0 and we want to minimize, that's perfect
        rawPercent = targetNum >= 0 ? 100 : 0; 
      } else {
        rawPercent = (targetNum / actualNum) * 100;
      }
      break;

    case TrackingType.ZERO_BASED:
      // Target is exactly 0. Actual 0 = 100%, else 0%
      rawPercent = actualNum === 0 ? 100 : 0;
      break;

    case TrackingType.TIMELINE:
      // Assuming target and actual are dates or timestamps (or we fallback to simple boolean logic)
      // If we can parse them as dates:
      const targetDate = new Date(target.toString());
      const actualDate = new Date(actual.toString());
      
      if (!isNaN(targetDate.getTime()) && !isNaN(actualDate.getTime())) {
        rawPercent = actualDate.getTime() <= targetDate.getTime() ? 100 : 0;
      } else {
        // Fallback for TIMELINE if not valid dates
        rawPercent = actualNum >= targetNum ? 100 : 0;
      }
      break;

    default:
      rawPercent = 0;
  }

  return normalizePercentage(rawPercent, cap);
}
