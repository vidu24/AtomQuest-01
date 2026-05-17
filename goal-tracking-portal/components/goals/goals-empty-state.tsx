import { Target } from "lucide-react";
import { Button } from "@/components/ui/button";

type GoalsEmptyStateProps = {
  onStart: () => void;
};

export function GoalsEmptyState({ onStart }: GoalsEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-16 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Target className="size-7" />
      </div>
      <h3 className="text-lg font-semibold">No goal sheet yet</h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Create your goal sheet for the active cycle. Add up to 8 goals with a total
        weightage of 100%.
      </p>
      <Button className="mt-6" onClick={onStart}>
        Start goal sheet
      </Button>
    </div>
  );
}
