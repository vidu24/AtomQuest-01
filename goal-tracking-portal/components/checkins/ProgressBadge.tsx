"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ProgressBadgeProps {
  progress: number; // 0 to 100+
  className?: string;
}

export function ProgressBadge({ progress, className }: ProgressBadgeProps) {
  // Determine color based on progress percentage
  // Red < 50%, Yellow 50-80%, Green > 80%
  let variantClass = "";
  if (progress < 50) {
    variantClass = "bg-red-100 text-red-800 hover:bg-red-100/80 dark:bg-red-900/30 dark:text-red-400";
  } else if (progress < 80) {
    variantClass = "bg-yellow-100 text-yellow-800 hover:bg-yellow-100/80 dark:bg-yellow-900/30 dark:text-yellow-400";
  } else {
    variantClass = "bg-emerald-100 text-emerald-800 hover:bg-emerald-100/80 dark:bg-emerald-900/30 dark:text-emerald-400";
  }

  return (
    <Badge
      variant="outline"
      className={cn("font-medium px-2 py-0.5 border-transparent", variantClass, className)}
    >
      {progress.toFixed(1)}% Achieved
    </Badge>
  );
}
