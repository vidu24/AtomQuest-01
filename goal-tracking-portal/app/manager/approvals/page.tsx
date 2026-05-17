import type { Metadata } from "next";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { ApprovalWorkbench } from "@/components/manager/approval-workbench";

export const metadata: Metadata = {
  title: "Approvals",
};

export default function ManagerApprovalsPage() {
  return (
    <DashboardPage
      title="Approvals"
      description="Review team goal sheets, edit targets inline, approve or return for rework"
    >
      <ApprovalWorkbench />
    </DashboardPage>
  );
}
