"use client";

import { Link2, Lock, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { THRUST_AREAS, UOM_TYPES } from "@/constants/goals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EditGoalModal } from "@/components/audit/EditGoalModal";
import { ChangeHistoryModal } from "@/components/audit/ChangeHistoryModal";
import type { GoalFormValues } from "@/types/goal-sheet";

type GoalFormCardProps = {
  index: number;
  goal: GoalFormValues;
  disabled?: boolean;
  canRemove: boolean;
  isSharedLinked?: boolean;
  isLocked?: boolean;
  onChange: (goal: GoalFormValues) => void;
  onRemove: () => void;
};

export function GoalFormCard({
  index,
  goal,
  disabled,
  canRemove,
  isSharedLinked,
  isLocked,
  onChange,
  onRemove,
}: GoalFormCardProps) {
  const sharedReadOnly = Boolean(isSharedLinked);
  const locked = Boolean(isLocked);
  const fieldsDisabled = disabled || locked;
  const update = (patch: Partial<GoalFormValues>) => {
    if (sharedReadOnly) {
      if ("weightage" in patch) onChange({ ...goal, weightage: patch.weightage! });
      return;
    }
    onChange({ ...goal, ...patch });
  };

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-4">
        <div>
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            Goal {index + 1}
            {sharedReadOnly ? (
              <Badge variant="outline" className="text-[10px] font-normal">
                <Link2 className="mr-1 size-3" />
                Shared KPI
              </Badge>
            ) : null}
            {locked ? (
              <Badge variant="secondary" className="text-[10px] font-normal">
                <Lock className="mr-1 size-3" />
                Locked
              </Badge>
            ) : null}
          </CardTitle>
          <CardDescription>
            {sharedReadOnly
              ? "Title and target are read-only. Adjust weightage only."
              : "Define objective, measure, and weight"}
          </CardDescription>
        </div>
        <div className="flex items-center space-x-2">
          {locked && goal.id ? (
            <>
              <ChangeHistoryModal goalId={goal.id} />
              <EditGoalModal
                goalId={goal.id}
                initialTarget={goal.target}
                initialWeightage={goal.weightage}
                initialDescription={goal.description}
                onUpdated={() => window.location.reload()}
              />
            </>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            disabled={fieldsDisabled || !canRemove}
            aria-label={`Remove goal ${index + 1}`}
          >
            <Trash2 className="size-4 text-muted-foreground" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor={`title-${index}`}>Title</Label>
          <Input
            id={`title-${index}`}
            value={goal.title}
            onChange={(e) => update({ title: e.target.value })}
            placeholder="e.g. Reduce deployment lead time"
            disabled={fieldsDisabled || sharedReadOnly}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor={`description-${index}`}>Description</Label>
          <Textarea
            id={`description-${index}`}
            value={goal.description}
            onChange={(e) => update({ description: e.target.value })}
            placeholder="Describe the goal, success criteria, and scope..."
            rows={3}
            disabled={fieldsDisabled || sharedReadOnly}
          />
        </div>
        <div className="space-y-2">
          <Label>Thrust area</Label>
          <Select
            value={goal.thrustArea || undefined}
            onValueChange={(v) => update({ thrustArea: v ?? "" })}
            disabled={fieldsDisabled || sharedReadOnly}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select thrust area" />
            </SelectTrigger>
            <SelectContent>
              {THRUST_AREAS.map((area) => (
                <SelectItem key={area} value={area}>
                  {area}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Unit of measure</Label>
          <Select
            value={goal.uomType}
            onValueChange={(v) =>
              update({ uomType: v as GoalFormValues["uomType"] })
            }
            disabled={fieldsDisabled || sharedReadOnly}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UOM_TYPES.map((uom) => (
                <SelectItem key={uom.value} value={uom.value}>
                  {uom.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`target-${index}`}>Target</Label>
          <Input
            id={`target-${index}`}
            value={goal.target}
            onChange={(e) => update({ target: e.target.value })}
            placeholder="Measurable target"
            disabled={fieldsDisabled || sharedReadOnly}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`weightage-${index}`}>Weightage (%)</Label>
          <Input
            id={`weightage-${index}`}
            type="number"
            min={10}
            max={100}
            step={0.5}
            value={goal.weightage}
            onChange={(e) => update({ weightage: Number(e.target.value) })}
            disabled={fieldsDisabled}
          />
        </div>
      </CardContent>
    </Card>
  );
}
