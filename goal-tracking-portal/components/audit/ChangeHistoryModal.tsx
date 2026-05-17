"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Clock, History } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type GoalHistoryLog = {
  id: string;
  createdAt: string;
  user?: { name: string | null; email: string } | null;
  metadata?: {
    oldValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
  };
};

export function ChangeHistoryModal({ goalId }: { goalId: string }) {
  const [history, setHistory] = useState<GoalHistoryLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const fetchHistory = async () => {
    if (history.length > 0) return; // already fetched
    try {
      setLoading(true);
      const res = await fetch(`/api/goals/${goalId}?history=true`);
      if (res.ok) {
        const json = await res.json();
        setHistory(json.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      fetchHistory();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <History className="h-4 w-4 mr-2" />
            History
          </Button>
        }
      />
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Goal Edit History</DialogTitle>
          <DialogDescription>
            Audit log of all modifications made to this goal post-approval.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading history...</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No edits have been made to this goal.</p>
          ) : (
            <div className="relative border-l border-muted-foreground/30 ml-3 space-y-6">
              {history.map((log) => (
                <div key={log.id} className="relative pl-6">
                  <span className="absolute -left-[5px] top-1 rounded-full bg-background border border-primary h-2 w-2" />
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-sm">
                      {log.user?.name || log.user?.email || "Unknown User"}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {format(new Date(log.createdAt), "MMM d, yyyy h:mm a")}
                    </span>
                  </div>
                  <div className="bg-muted p-3 rounded-md text-sm space-y-2 mt-2">
                    {Object.keys(log.metadata?.newValues || {}).map((key) => (
                      <div key={key} className="grid grid-cols-[100px_1fr] gap-2">
                        <span className="font-medium capitalize text-muted-foreground">{key}:</span>
                        <div>
                          <span className="line-through text-destructive mr-2">
                            {String(log.metadata?.oldValues?.[key])}
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            {String(log.metadata?.newValues?.[key])}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
