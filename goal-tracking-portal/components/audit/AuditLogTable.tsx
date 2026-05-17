"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { AuditAction } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type AuditLogRow = {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  metadata?: {
    oldValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
  };
  user?: { name: string | null } | null;
};

interface AuditLogTableProps {
  entityType?: string;
  action?: AuditAction;
}

export function AuditLogTable({ entityType, action }: AuditLogTableProps) {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let url = `/api/audit?pageSize=50`;
    if (entityType) url += `&entityType=${entityType}`;
    if (action) url += `&action=${action}`;

    fetch(url)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setLogs(json.data.logs);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [entityType, action]);

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading audit logs...</div>;
  }

  if (logs.length === 0) {
    return <div className="text-center py-8 text-muted-foreground">No audit logs found.</div>;
  }

  return (
    <div className="border rounded-md overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Entity Type</TableHead>
            <TableHead>Entity ID</TableHead>
            <TableHead>Changes / Metadata</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="whitespace-nowrap">
                {format(new Date(log.createdAt), "MMM d, yyyy HH:mm:ss")}
              </TableCell>
              <TableCell>{log.user?.name || log.userId || "System"}</TableCell>
              <TableCell>
                <Badge variant="outline">{log.action}</Badge>
              </TableCell>
              <TableCell>{log.entityType}</TableCell>
              <TableCell className="font-mono text-xs">{log.entityId.slice(-8)}</TableCell>
              <TableCell className="max-w-md">
                {log.action === "UPDATE" && log.metadata?.newValues ? (
                  <div className="space-y-1">
                    {Object.keys(log.metadata.newValues).map((key) => (
                      <div key={key} className="text-xs">
                        <span className="font-medium">{key}:</span>{" "}
                        <span className="line-through text-destructive mr-1">
                          {String(log.metadata?.oldValues?.[key])}
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {String(log.metadata?.newValues?.[key])}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <pre className="text-xs text-muted-foreground truncate max-w-xs">
                    {JSON.stringify(log.metadata)}
                  </pre>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
