"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface BarChartAnalyticsProps {
  data: {
    name: string;
    value: number;
  }[];
  xAxisKey?: string;
  barDataKey?: string;
  fillColor?: string;
}

export function BarChartAnalytics({
  data,
  xAxisKey = "name",
  barDataKey = "value",
  fillColor = "hsl(var(--primary))",
}: BarChartAnalyticsProps) {
  if (!data || data.length === 0) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">No data available</div>;
  }

  return (
    <div className="h-[300px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 30, left: 0, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
          <XAxis 
            dataKey={xAxisKey} 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${value}%`}
          />
          <Tooltip 
            cursor={{ fill: "hsl(var(--muted)/0.5)" }}
            contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
            itemStyle={{ color: "hsl(var(--foreground))" }}
            formatter={(value) => [`${value}%`, "Achievement"]}
          />
          <Bar dataKey={barDataKey} fill={fillColor} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
