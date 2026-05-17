"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ApiResponse } from "@/types";

type CycleRow = {
  id: string;
  name: string;
  year: number;
  quarter: number | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
  _count: { goalSheets: number; sharedGoals: number };
};

export function CyclesManager() {
  const [cycles, setCycles] = useState<CycleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [quarter, setQuarter] = useState("1");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const load = () => {
    setLoading(true);
    fetch("/api/cycles")
      .then((r) => r.json())
      .then((json: ApiResponse<CycleRow[]>) => {
        if (!json.success || !json.data) throw new Error(json.error);
        setCycles(json.data);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load cycles"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const activate = async (id: string) => {
    const res = await fetch(`/api/cycles/${id}/activate`, { method: "POST" });
    const json = await res.json();
    if (!json.success) {
      toast.error(json.error ?? "Failed to activate");
      return;
    }
    toast.success("Cycle activated");
    load();
  };

  const createCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/cycles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        year,
        quarter: parseInt(quarter, 10),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        setActive: cycles.every((c) => !c.isActive),
      }),
    });
    const json = await res.json();
    if (!json.success) {
      toast.error(json.error ?? "Failed to create cycle");
      return;
    }
    toast.success("Cycle created");
    setName("");
    load();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create goal cycle</CardTitle>
          <CardDescription>Define review periods for goal sheets and check-ins.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={createCycle} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="cycle-name">Name</Label>
              <Input
                id="cycle-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="FY2026 Q2"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cycle-year">Year</Label>
              <Input
                id="cycle-year"
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value, 10))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cycle-quarter">Quarter</Label>
              <Input
                id="cycle-quarter"
                type="number"
                min={1}
                max={4}
                value={quarter}
                onChange={(e) => setQuarter(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="start">Start date</Label>
              <Input
                id="start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">End date</Label>
              <Input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
            <div className="flex items-end">
              <Button type="submit">Add cycle</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading cycles...</p>
      ) : (
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Sheets</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cycles.map((cycle) => (
                <TableRow key={cycle.id}>
                  <TableCell className="font-medium">{cycle.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(cycle.startDate), "MMM d, yyyy")} –{" "}
                    {format(new Date(cycle.endDate), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>{cycle._count.goalSheets}</TableCell>
                  <TableCell>
                    {cycle.isActive ? (
                      <Badge>Active</Badge>
                    ) : (
                      <Badge variant="outline">Inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {!cycle.isActive && (
                      <Button size="sm" variant="outline" onClick={() => activate(cycle.id)}>
                        Set active
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
