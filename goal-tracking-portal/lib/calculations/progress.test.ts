import { describe, expect, it } from "vitest";
import { TrackingType } from "@prisma/client";
import { calculateProgress, normalizePercentage } from "./progress";

describe("normalizePercentage", () => {
  it("clamps to 0–cap and handles invalid values", () => {
    expect(normalizePercentage(-10)).toBe(0);
    expect(normalizePercentage(150, 100)).toBe(100);
    expect(normalizePercentage(NaN)).toBe(0);
    expect(normalizePercentage(Infinity)).toBe(0);
  });
});

describe("calculateProgress", () => {
  it("MAXIMIZE: actual / target (BRD Max UoM style)", () => {
    expect(calculateProgress(100, 50, TrackingType.MAXIMIZE)).toBe(50);
    expect(calculateProgress(100, 100, TrackingType.MAXIMIZE)).toBe(100);
    expect(calculateProgress(0, 10, TrackingType.MAXIMIZE)).toBe(100);
  });

  it("MINIMIZE: target / actual (BRD Min UoM style)", () => {
    expect(calculateProgress(100, 50, TrackingType.MINIMIZE)).toBe(100);
    expect(calculateProgress(100, 200, TrackingType.MINIMIZE)).toBe(50);
    expect(calculateProgress(50, 0, TrackingType.MINIMIZE)).toBe(100);
  });

  it("ZERO_BASED: 100% when actual is 0, else 0%", () => {
    expect(calculateProgress(0, 0, TrackingType.ZERO_BASED)).toBe(100);
    expect(calculateProgress(0, 5, TrackingType.ZERO_BASED)).toBe(0);
  });

  it("TIMELINE: 100% when completion is on or before deadline", () => {
    expect(
      calculateProgress("2026-12-31", "2026-06-01", TrackingType.TIMELINE)
    ).toBe(100);
    expect(
      calculateProgress("2026-06-01", "2026-12-31", TrackingType.TIMELINE)
    ).toBe(0);
  });

  it("handles comma-separated numbers", () => {
    expect(calculateProgress("1,000", "500", TrackingType.MAXIMIZE)).toBe(50);
  });
});
