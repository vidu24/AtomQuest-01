import type { Metadata } from "next";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { SharedGoalManager } from "@/components/shared-goals/shared-goal-manager";

export const metadata: Metadata = {
  title: "Shared Goals",
};

export default function AdminSharedGoalsPage() {
  return (
    <DashboardPage
      title="Shared Goals"
      description="Create departmental KPIs, bulk assign to employees, and cascade updates"
    >
      <SharedGoalManager />
    </DashboardPage>
  );
}
