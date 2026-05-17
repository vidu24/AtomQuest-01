"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ApiResponse } from "@/types";

type DashboardStats = {
  pendingCount: number;
  teamCount: number;
  approvedThisCycle: number;
  recentSubmissions: {
    id: string;
    status: string;
    submittedAt: string | null;
    user: { name: string | null; email: string };
    cycle: { name: string };
  }[];
};

export function ManagerDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/manager/dashboard")
      .then((r) => r.json())
      .then((json: ApiResponse<DashboardStats>) => {
        if (!json.success || !json.data) throw new Error(json.error);
        setStats(json.data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!stats) {
    return <p className="text-sm text-muted-foreground">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending approvals</CardTitle>
            <Clock className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.pendingCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Team members</CardTitle>
            <Users className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.teamCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Approved (YTD)</CardTitle>
            <CheckCircle2 className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.approvedThisCycle}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent team submissions</CardTitle>
          <Button variant="outline" size="sm" render={<Link href="/manager/approvals" />}>
            Open approvals
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {stats.recentSubmissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent submissions</p>
          ) : (
            stats.recentSubmissions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium text-sm">
                    {s.user.name ?? s.user.email}
                  </p>
                  <p className="text-xs text-muted-foreground">{s.cycle.name}</p>
                </div>
                <Badge variant="outline">{s.status.replace(/_/g, " ")}</Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
