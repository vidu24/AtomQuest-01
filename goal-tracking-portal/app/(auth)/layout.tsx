import { Target } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-muted/30 p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background" />
      <div className="relative mb-8 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Target className="size-5" />
        </div>
        <div>
          <p className="text-lg font-semibold tracking-tight">AtomQuest</p>
          <p className="text-sm text-muted-foreground">Goal Tracking Portal</p>
        </div>
      </div>
      {children}
    </div>
  );
}
