import type { GoalSheetStatus } from "@prisma/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, FileEdit, XCircle } from "lucide-react";

const STATUS_CONFIG: Record<
  GoalSheetStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: typeof FileEdit; description: string }
> = {
  DRAFT: {
    label: "Draft",
    variant: "secondary",
    icon: FileEdit,
    description: "Your goal sheet is editable. Save drafts or submit when ready.",
  },
  SUBMITTED: {
    label: "Submitted",
    variant: "outline",
    icon: Clock,
    description: "Submitted and awaiting manager review.",
  },
  PENDING_APPROVAL: {
    label: "Pending approval",
    variant: "outline",
    icon: Clock,
    description: "Your manager is reviewing this goal sheet.",
  },
  APPROVED: {
    label: "Approved",
    variant: "default",
    icon: CheckCircle2,
    description: "This goal sheet has been approved.",
  },
  REJECTED: {
    label: "Rejected",
    variant: "destructive",
    icon: XCircle,
    description: "Revise your goals and resubmit.",
  },
  REVISION_REQUESTED: {
    label: "Revision requested",
    variant: "destructive",
    icon: XCircle,
    description: "Please update your goals based on manager feedback.",
  },
};

type GoalSheetStatusBannerProps = {
  status: GoalSheetStatus;
  rejectionReason?: string | null;
  cycleName?: string;
};

export function GoalSheetStatusBanner({
  status,
  rejectionReason,
  cycleName,
}: GoalSheetStatusBannerProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <Alert>
      <Icon className="size-4" />
      <AlertTitle className="flex flex-wrap items-center gap-2">
        <span>{cycleName ?? "Goal sheet"}</span>
        <Badge variant={config.variant}>{config.label}</Badge>
      </AlertTitle>
      <AlertDescription>
        {config.description}
        {rejectionReason ? (
          <span className="mt-2 block text-destructive">
            Reason: {rejectionReason}
          </span>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
