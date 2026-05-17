"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface LineChartAnalyticsProps {
  data: {
    name: string;
    value: number;
  }[];
  xAxisKey?: string;
  lineDataKey?: string;
  strokeColor?: string;
}

export function LineChartAnalytics({
  data,
  xAxisKey = "name",
  lineDataKey = "value",
  strokeColor = "hsl(var(--primary))",
}: LineChartAnalyticsProps) {
  if (!data || data.length === 0) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">No data available</div>;
  }

  return (
    <div className="h-[300px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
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
            contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
            itemStyle={{ color: "hsl(var(--foreground))" }}
            formatter={(value) => [`${value}%`, "Average Achievement"]}
          />
          <Line 
            type="monotone" 
            dataKey={lineDataKey} 
            stroke={strokeColor} 
            strokeWidth={3}
            dot={{ r: 4, strokeWidth: 2 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
