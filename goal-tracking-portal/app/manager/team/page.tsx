import type { Metadata } from "next";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { TeamSubmissions } from "@/components/manager/team-submissions";

export const metadata: Metadata = {
  title: "Team",
};

export default function ManagerTeamPage() {
  return (
    <DashboardPage
      title="Team"
      description="Goal sheet status across your direct reports"
    >
      <TeamSubmissions />
    </DashboardPage>
  );
}
