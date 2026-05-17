"use client";

import { format } from "date-fns";
import { CheckInGoalStatus } from "@prisma/client";
import { GoalStatusBadge } from "./GoalStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export type CheckInHistoryItem = {
  id: string;
  quarter: number;
  year: number;
  status: string;
  submittedAt: Date | null;
  entries: {
    id: string;
    goalStatus: CheckInGoalStatus;
    achievementPercent: { toString(): string } | null;
    narrative: string | null;
    goal: { title: string };
  }[];
  comments: {
    id: string;
    body: string;
    createdAt: Date;
    user: { name: string | null; image: string | null };
  }[];
};

interface CheckInHistoryProps {
  checkIns: CheckInHistoryItem[];
}

export function CheckInHistory({ checkIns }: CheckInHistoryProps) {
  if (!checkIns || checkIns.length === 0) {
    return (
      <div className="text-center p-8 border rounded-lg bg-muted/20">
        <p className="text-muted-foreground">No check-in history available for this cycle.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-muted-foreground/20 before:to-transparent">
      {checkIns.map((checkIn) => (
        <div key={checkIn.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
          {/* Icon */}
          <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-primary text-primary-foreground shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
            <span className="text-xs font-bold">Q{checkIn.quarter}</span>
          </div>
          
          {/* Content */}
          <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border bg-card text-card-foreground shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-lg">Q{checkIn.quarter} {checkIn.year}</h3>
              <Badge variant={checkIn.status === "REVIEWED" ? "default" : "secondary"}>
                {checkIn.status}
              </Badge>
            </div>
            
            <div className="text-sm text-muted-foreground mb-4">
              Submitted on {checkIn.submittedAt ? format(new Date(checkIn.submittedAt), "MMM d, yyyy") : "Draft"}
            </div>

            <div className="space-y-3 mb-4">
              {checkIn.entries.map((entry) => (
                <div key={entry.id} className="text-sm">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-medium text-foreground">{entry.goal.title}</span>
                    <div className="flex items-center gap-2">
                      <GoalStatusBadge status={entry.goalStatus} />
                      <span className="font-semibold text-primary">
                        {entry.achievementPercent?.toString()}%
                      </span>
                    </div>
                  </div>
                  {entry.narrative && (
                    <p className="text-muted-foreground text-xs mt-1 italic border-l-2 pl-2">
                      &ldquo;{entry.narrative}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Comments */}
            {checkIn.comments && checkIn.comments.length > 0 && (
              <div className="pt-4 border-t space-y-3">
                <h4 className="text-xs font-semibold uppercase text-muted-foreground">Manager Feedback</h4>
                {checkIn.comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <Avatar className="w-6 h-6">
                      <AvatarImage src={comment.user.image || undefined} />
                      <AvatarFallback>{comment.user.name?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div className="text-sm flex-1">
                      <div className="bg-muted p-2 rounded-md">
                        <p className="text-foreground">{comment.body}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground mt-1 inline-block">
                        {format(new Date(comment.createdAt), "MMM d, h:mm a")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
