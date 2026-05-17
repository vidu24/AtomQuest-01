import type { Metadata } from "next";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { GoalSheetEditor } from "@/components/goals/goal-sheet-editor";

export const metadata: Metadata = {
  title: "Goals",
  description: "Create and manage your goal sheet",
};

export default function EmployeeGoalsPage() {
  return (
    <DashboardPage
      title="My Goals"
      description="Create your goal sheet, allocate weightage, and submit for manager approval"
    >
      <GoalSheetEditor />
    </DashboardPage>
  );
}
