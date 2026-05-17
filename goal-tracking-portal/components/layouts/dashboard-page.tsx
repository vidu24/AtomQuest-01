import { DashboardHeader } from "@/components/layouts/dashboard-header";

type DashboardPageProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
};

export function DashboardPage({ title, description, children }: DashboardPageProps) {
  return (
    <>
      <DashboardHeader title={title} description={description} />
      <main className="flex flex-1 flex-col gap-4 p-4 md:p-6">{children}</main>
    </>
  );
}
