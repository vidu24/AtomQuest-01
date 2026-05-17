import { DashboardShell } from "@/components/layouts/dashboard-shell";

export default function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell role="MANAGER">{children}</DashboardShell>;
}
