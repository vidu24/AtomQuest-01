"use client";

import { cn } from "@/lib/utils";

interface HeatmapData {
  department: string;
  achievement: number; // 0 to 100
}

interface HeatmapAnalyticsProps {
  data: HeatmapData[];
}

export function HeatmapAnalytics({ data }: HeatmapAnalyticsProps) {
  if (!data || data.length === 0) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">No data available</div>;
  }

  // Function to determine color intensity based on achievement
  const getIntensityClass = (value: number) => {
    if (value === 0) return "bg-muted";
    if (value < 25) return "bg-emerald-100 dark:bg-emerald-950";
    if (value < 50) return "bg-emerald-300 dark:bg-emerald-800";
    if (value < 75) return "bg-emerald-500 dark:bg-emerald-600";
    return "bg-emerald-700 dark:bg-emerald-400";
  };

  return (
    <div className="w-full mt-4 space-y-2">
      <div className="grid grid-cols-2 gap-4">
        {data.map((item) => (
          <div key={item.department} className="flex flex-col space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium truncate pr-2">{item.department}</span>
              <span className="text-muted-foreground">{item.achievement}%</span>
            </div>
            <div 
              className={cn(
                "h-8 rounded-md w-full transition-colors flex items-center justify-center",
                getIntensityClass(item.achievement)
              )}
              title={`${item.department}: ${item.achievement}%`}
            >
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end space-x-2 pt-4 text-xs text-muted-foreground">
        <span>0%</span>
        <div className="flex h-3 space-x-1">
          <div className="w-4 bg-muted rounded-sm"></div>
          <div className="w-4 bg-emerald-100 dark:bg-emerald-950 rounded-sm"></div>
          <div className="w-4 bg-emerald-300 dark:bg-emerald-800 rounded-sm"></div>
          <div className="w-4 bg-emerald-500 dark:bg-emerald-600 rounded-sm"></div>
          <div className="w-4 bg-emerald-700 dark:bg-emerald-400 rounded-sm"></div>
        </div>
        <span>100%</span>
      </div>
    </div>
  );
}
