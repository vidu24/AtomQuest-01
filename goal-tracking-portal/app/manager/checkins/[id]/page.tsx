import { redirect } from "next/navigation";
import { format } from "date-fns";
import { Role } from "@prisma/client";

import { requireSession } from "@/lib/api-auth";
import { getCheckInById } from "@/services/checkin.service";
import { DashboardPage } from "@/components/layouts/dashboard-page";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ReviewCheckInForm } from "@/components/checkins/ReviewCheckInForm";
import { ProgressBadge } from "@/components/checkins/ProgressBadge";
import { GoalStatusBadge } from "@/components/checkins/GoalStatusBadge";

export default async function ManagerCheckInReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { session } = await requireSession([Role.MANAGER]);
  if (!session) redirect("/login");

  const { id } = await params;
  const checkIn = await getCheckInById(id);
  
  if (!checkIn || checkIn.user?.managerId !== session.user.id) {
    redirect("/manager/checkins");
  }

  return (
    <DashboardPage
      title={`Review: Q${checkIn.quarter} ${checkIn.year} Check-in`}
      description={`Review the progress submitted by ${checkIn.user.name}`}
    >
      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column: Form and details */}
        <div className="md:col-span-2 space-y-6">
          {checkIn.entries.map((entry, index) => (
            <Card key={entry.id}>
              <CardHeader className="pb-3 border-b">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">Goal {index + 1}: {entry.goal.title}</CardTitle>
                    <CardDescription className="mt-1">
                      Target: {entry.goal.target} ({entry.goal.uomType})
                    </CardDescription>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <GoalStatusBadge status={entry.goalStatus} />
                    <ProgressBadge progress={Number(entry.achievementPercent) || 0} />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="grid gap-4 md:grid-cols-2 rounded-lg border bg-muted/30 p-4">
                  <div>
                    <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                      Planned (Target)
                    </h4>
                    <p className="text-lg font-medium">{entry.goal.target}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                      Actual
                    </h4>
                    <p className="text-lg font-medium text-primary">{entry.actualValue}</p>
                  </div>
                </div>
                {entry.narrative && (
                  <div>
                    <h4 className="text-sm font-semibold mb-1">Employee Narrative</h4>
                    <div className="bg-muted p-3 rounded-md italic text-muted-foreground text-sm">
                      &ldquo;{entry.narrative}&rdquo;
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Right Column: Meta info and Review Form */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Employee Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4 mb-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={checkIn.user.image || undefined} />
                  <AvatarFallback>{checkIn.user.name?.charAt(0) || "U"}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-base">{checkIn.user.name}</p>
                  <p className="text-sm text-muted-foreground">{checkIn.user.jobTitle}</p>
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                <p>Submitted: {checkIn.submittedAt ? format(new Date(checkIn.submittedAt), "PPP p") : "Unknown"}</p>
                <p className="mt-1">Status: <span className="font-semibold text-foreground">{checkIn.status}</span></p>
              </div>
            </CardContent>
          </Card>

          {checkIn.status === "SUBMITTED" ? (
            <Card>
              <CardHeader>
                <CardTitle>Manager Review</CardTitle>
                <CardDescription>Provide feedback on this check-in.</CardDescription>
              </CardHeader>
              <CardContent>
                <ReviewCheckInForm checkInId={checkIn.id} />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Manager Feedback</CardTitle>
              </CardHeader>
              <CardContent>
                {checkIn.comments.length > 0 ? (
                  <div className="space-y-4">
                    {checkIn.comments.map((comment) => (
                      <div key={comment.id} className="bg-muted p-3 rounded-md text-sm">
                        <p>{comment.body}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(comment.createdAt), "MMM d, yyyy h:mm a")}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No feedback provided.</p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardPage>
  );
}
