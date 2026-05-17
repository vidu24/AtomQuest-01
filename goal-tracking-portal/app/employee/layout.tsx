import { DashboardShell } from "@/components/layouts/dashboard-shell";

export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell role="EMPLOYEE">{children}</DashboardShell>;
}
