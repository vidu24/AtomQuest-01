import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboardPathForRole } from "@/lib/permissions/rbac";

export default async function HomePage() {
  const session = await auth();

  if (session?.user?.role) {
    redirect(getDashboardPathForRole(session.user.role));
  }

  redirect("/login");
}
