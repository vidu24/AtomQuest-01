"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiResponse } from "@/types";

type TeamSheet = {
  id: string;
  status: string;
  version: number;
  submittedAt: string | null;
  user: { id: string; name: string | null; email: string; department: string | null };
  cycle: { name: string };
  goals: { id: string; status: string }[];
  approvals: { id: string; status: string }[];
};

export function TeamSubmissions() {
  const [team, setTeam] = useState<TeamSheet[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/manager/team")
      .then((r) => r.json())
      .then((json: ApiResponse<TeamSheet[]>) => {
        if (!json.success || !json.data) throw new Error(json.error);
        setTeam(json.data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  if (error) return <p className="text-sm text-destructive">{error}</p>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Team goal sheets</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="pb-2 pr-4 font-medium">Employee</th>
                <th className="pb-2 pr-4 font-medium">Cycle</th>
                <th className="pb-2 pr-4 font-medium">Goals</th>
                <th className="pb-2 pr-4 font-medium">Status</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {team.map((row) => (
                <tr key={row.id} className="border-b last:border-0">
                  <td className="py-3 pr-4">
                    <p className="font-medium">{row.user.name ?? row.user.email}</p>
                    {row.user.department ? (
                      <p className="text-xs text-muted-foreground">{row.user.department}</p>
                    ) : null}
                  </td>
                  <td className="py-3 pr-4">{row.cycle.name}</td>
                  <td className="py-3 pr-4">{row.goals.length}</td>
                  <td className="py-3 pr-4">
                    <Badge variant="outline">{row.status.replace(/_/g, " ")}</Badge>
                  </td>
                  <td className="py-3">
                    {row.approvals.some((a) => a.status === "PENDING") ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        render={<Link href="/manager/approvals" />}
                      >
                        Review
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
