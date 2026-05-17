import type { UomType } from "@prisma/client";

export const THRUST_AREAS = [
  "Revenue Growth",
  "Operational Excellence",
  "Customer Experience",
  "Innovation",
  "People & Culture",
  "Risk & Compliance",
  "Digital Transformation",
  "Sustainability",
] as const;

export const UOM_TYPES: { value: UomType; label: string; hint: string }[] = [
  { value: "NUMBER", label: "Number", hint: "e.g. 150 units" },
  { value: "PERCENTAGE", label: "Percentage", hint: "e.g. 95%" },
  { value: "CURRENCY", label: "Currency", hint: "e.g. $2.5M" },
  { value: "BOOLEAN", label: "Yes / No", hint: "e.g. Completed" },
  { value: "RATING", label: "Rating", hint: "e.g. 4.5 / 5" },
  { value: "TEXT", label: "Text", hint: "Qualitative target" },
];

export const GOAL_LIMITS = {
  MAX_GOALS: 8,
  MIN_GOALS: 1,
  MIN_WEIGHTAGE: 10,
  MAX_WEIGHTAGE: 100,
  TARGET_WEIGHTAGE_TOTAL: 100,
  WEIGHTAGE_TOLERANCE: 0.01,
} as const;

export const DEMO_PASSWORD = "Demo@12345";
