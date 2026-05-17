"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, RotateCcw, Save, X } from "lucide-react";
import { useApprovalStore } from "@/store/approval-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GoalFormCard } from "@/components/goals/goal-form-card";
import { WeightageSummary } from "@/components/goals/weightage-summary";
import { ActivityTimeline } from "@/components/manager/activity-timeline";
import { cn } from "@/lib/utils";

export function ApprovalWorkbench() {
  const {
    pending,
    selectedApprovalId,
    sheet,
    goals,
    timeline,
    isLoading,
    isSaving,
    error,
    fetchPending,
    selectApproval,
    updateGoal,
    saveReview,
    approve,
    reject,
    requestRevision,
  } = useApprovalStore();

  const [comments, setComments] = useState("");

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const isReviewable =
    sheet?.status === "PENDING_APPROVAL" || sheet?.status === "SUBMITTED";

  async function handleSave() {
    try {
      await saveReview();
      toast.success("Review changes saved");
    } catch {
      toast.error("Failed to save changes");
    }
  }

  async function handleApprove() {
    try {
      await approve(comments || undefined);
      toast.success("Goal sheet approved — goals locked");
      setComments("");
    } catch {
      toast.error("Failed to approve");
    }
  }

  async function handleReject() {
    if (!comments.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }
    try {
      await reject(comments);
      toast.success("Goal sheet rejected");
      setComments("");
    } catch {
      toast.error("Failed to reject");
    }
  }

  async function handleRevision() {
    if (comments.trim().length < 5) {
      toast.error("Please provide rework feedback (min 5 characters)");
      return;
    }
    try {
      await requestRevision(comments);
      toast.success("Returned to employee for rework");
      setComments("");
    } catch {
      toast.error("Failed to request revision");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pending approvals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 p-0 pb-4">
          {isLoading && pending.length === 0 ? (
            <p className="px-4 text-sm text-muted-foreground">Loading...</p>
          ) : pending.length === 0 ? (
            <p className="px-4 text-sm text-muted-foreground">No pending submissions</p>
          ) : (
            pending.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectApproval(item.id)}
                className={cn(
                  "w-full border-b px-4 py-3 text-left transition-colors hover:bg-muted/50",
                  selectedApprovalId === item.id && "bg-muted",
                )}
              >
                <p className="font-medium text-sm">
                  {item.goalSheet.user.name ?? item.goalSheet.user.email}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.goalSheet.cycle.name} · {item.goalSheet.goals.length} goals
                </p>
              </button>
            ))
          )}
        </CardContent>
      </Card>

      <div className="space-y-6">
        {!sheet ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Select a submission to review
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">Goal sheet review</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Version {sheet.version} · {sheet.status.replace(/_/g, " ")}
                  </p>
                </div>
                <Badge>{sheet.status}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                {error ? (
                  <p className="text-sm text-destructive">{error}</p>
                ) : null}
                <WeightageSummary goals={goals} />
                {goals.map((goal, index) => (
                  <GoalFormCard
                    key={goal.id ?? `review-${index}`}
                    index={index}
                    goal={goal}
                    disabled={!isReviewable || isSaving}
                    canRemove={false}
                    isSharedLinked={Boolean(goal.sharedGoalId)}
                    onChange={(g) => updateGoal(index, g)}
                    onRemove={() => undefined}
                  />
                ))}
                {isReviewable ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleSave}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 size-4" />
                      )}
                      Save edits
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {isReviewable ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Decision</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="comments">Comments / feedback</Label>
                    <Textarea
                      id="comments"
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      placeholder="Required for reject or revision..."
                      rows={3}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={handleApprove} disabled={isSaving}>
                      <Check className="mr-2 size-4" />
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleRevision}
                      disabled={isSaving}
                    >
                      <RotateCcw className="mr-2 size-4" />
                      Return for rework
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleReject}
                      disabled={isSaving}
                    >
                      <X className="mr-2 size-4" />
                      Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Approval history & activity</CardTitle>
              </CardHeader>
              <CardContent>
                <ActivityTimeline events={timeline} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
