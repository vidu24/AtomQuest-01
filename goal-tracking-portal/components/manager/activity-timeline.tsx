"use client";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

type TimelineEvent = {
  id: string;
  type: string;
  action: string;
  title: string;
  description?: string;
  actor?: string;
  createdAt: string;
};

function formatRelative(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

type ActivityTimelineProps = {
  events: TimelineEvent[];
};

export function ActivityTimeline({ events }: ActivityTimelineProps) {
  if (events.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity recorded yet.</p>;
  }

  return (
    <ScrollArea className="h-[min(420px,50vh)] pr-3">
      <ul className="space-y-4">
        {events.map((event) => (
          <li key={event.id} className="relative border-l-2 border-border pl-4">
            <span className="absolute -left-[5px] top-1.5 size-2 rounded-full bg-primary" />
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-[10px]">
                {event.action}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatRelative(event.createdAt)}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium">{event.title}</p>
            {event.actor ? (
              <p className="text-xs text-muted-foreground">by {event.actor}</p>
            ) : null}
            {event.description ? (
              <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">
                {event.description}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
