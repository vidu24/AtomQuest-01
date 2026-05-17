import { redirect } from "next/navigation";
import { format } from "date-fns";
import { Role } from "@prisma/client";

import { requireSession } from "@/lib/api-auth";
import { getUserProfile } from "@/services/user.service";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/constants/roles";

export const metadata = { title: "Profile" };

export default async function EmployeeProfilePage() {
  const { session } = await requireSession([Role.EMPLOYEE, Role.MANAGER, Role.ADMIN]);
  if (!session) redirect("/login");

  const profile = await getUserProfile(session.user.id);
  if (!profile) redirect("/login");

  return (
    <DashboardPage title="Profile" description="Your account and workspace preferences">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Your identity in AtomQuest</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{profile.name ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{profile.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role</span>
              <Badge variant="outline">{ROLE_LABELS[profile.role]}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Department</span>
              <span>{profile.department ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Job title</span>
              <span>{profile.jobTitle ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Member since</span>
              <span>{format(new Date(profile.createdAt), "MMM d, yyyy")}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reporting line</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {profile.manager ? (
              <div>
                <p className="text-muted-foreground text-xs uppercase mb-1">Manager</p>
                <p className="font-medium">{profile.manager.name}</p>
                <p className="text-muted-foreground">{profile.manager.email}</p>
                {profile.manager.jobTitle && (
                  <p className="text-xs mt-1">{profile.manager.jobTitle}</p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">No manager assigned.</p>
            )}
            {profile.directReports.length > 0 && (
              <div>
                <p className="text-muted-foreground text-xs uppercase mb-2">Direct reports</p>
                <ul className="space-y-1">
                  {profile.directReports.map((r) => (
                    <li key={r.id}>
                      {r.name} <span className="text-muted-foreground">({r.email})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Goal sheet history</CardTitle>
          </CardHeader>
          <CardContent>
            {profile.goalSheets.length === 0 ? (
              <p className="text-sm text-muted-foreground">No goal sheets yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {profile.goalSheets.map((sheet) => (
                  <li
                    key={sheet.id}
                    className="flex justify-between items-center border-b pb-2 last:border-0"
                  >
                    <span>
                      {sheet.cycle.name} ({sheet.cycle.year})
                    </span>
                    <Badge variant="secondary">{sheet.status.replace(/_/g, " ")}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
