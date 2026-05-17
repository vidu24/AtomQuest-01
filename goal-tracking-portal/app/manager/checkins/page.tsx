import { redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { Role } from "@prisma/client";

import { requireSession } from "@/lib/api-auth";
import { listPendingReviews } from "@/services/checkin.service";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default async function ManagerCheckInsPage() {
  const { session } = await requireSession([Role.MANAGER]);
  if (!session) redirect("/login");

  const pendingCheckIns = await listPendingReviews(session.user.id);

  return (
    <DashboardPage
      title="Team Check-ins"
      description="Review and comment on quarterly check-ins submitted by your team."
    >
      {pendingCheckIns.length === 0 ? (
        <div className="p-8 text-center bg-muted/20 border rounded-lg">
          <h2 className="text-xl font-semibold mb-2">All Caught Up!</h2>
          <p className="text-muted-foreground">
            There are no pending check-ins requiring your review.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {pendingCheckIns.map((checkIn) => (
            <Card key={checkIn.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-4 mb-2">
                  <Avatar>
                    <AvatarImage src={checkIn.user.image || undefined} />
                    <AvatarFallback>{checkIn.user.name?.charAt(0) || "U"}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-base">{checkIn.user.name}</CardTitle>
                    <CardDescription>{checkIn.user.jobTitle || "Employee"}</CardDescription>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm mt-4 pt-4 border-t">
                  <span className="font-medium text-foreground">
                    Q{checkIn.quarter} {checkIn.year} Check-in
                  </span>
                  <span className="text-muted-foreground">
                    {checkIn.submittedAt ? format(new Date(checkIn.submittedAt), "MMM d") : ""}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  render={<Link href={`/manager/checkins/${checkIn.id}`} className="w-full" />}
                  className="w-full"
                >
                  Review Check-in
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardPage>
  );
}
