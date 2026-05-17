export type { SessionUser } from "./auth";
export type { NavItem, RoleNavigation } from "./navigation";
export type {
  GoalFormValues,
  SerializedGoal,
  SerializedGoalSheet,
  SharedGoalOption,
} from "./goal-sheet";

export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};
