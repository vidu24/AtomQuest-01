import type {
  ApprovalStatus,
  GoalSheetStatus,
  GoalStatus,
  UomType,
} from "@prisma/client";

export type SerializedGoal = {
  id: string;
  goalSheetId: string;
  title: string;
  description: string;
  thrustArea: string;
  uomType: UomType;
  target: string;
  weightage: number;
  status: GoalStatus;
  sortOrder: number;
  sharedGoalId: string | null;
  actualValue?: string | null;
  achievementPercent?: number | null;
  isSharedLinked?: boolean;
  isLocked?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SerializedGoalSheet = {
  id: string;
  userId: string;
  cycleId: string;
  version: number;
  status: GoalSheetStatus;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  goals: SerializedGoal[];
  cycle: {
    id: string;
    name: string;
    year: number;
    quarter: number | null;
  };
};

export type GoalFormValues = {
  id?: string;
  title: string;
  description: string;
  thrustArea: string;
  uomType: UomType;
  target: string;
  weightage: number;
  sharedGoalId?: string | null;
};

export type SharedGoalOption = {
  id: string;
  title: string;
  thrustArea: string;
  uomType: UomType;
  target: string;
};
