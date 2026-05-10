"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function AnalyticsChart({
  data,
  labels,
}: {
  data: Array<{ date: string; workouts: number; calories: number }>;
  labels: { calories: string; workoutCount: string };
}) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 16, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.18)" vertical={false} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={10} fontSize={12} />
          <YAxis yAxisId="left" tickLine={false} axisLine={false} width={42} fontSize={12} />
          <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} width={42} fontSize={12} />
          <Tooltip
            contentStyle={{
              borderRadius: 16,
              border: "1px solid rgba(148,163,184,0.18)",
              boxShadow: "0 12px 34px rgba(15,23,42,0.14)",
            }}
          />
          <Legend />
          <Bar yAxisId="left" dataKey="calories" name={labels.calories} fill="#2563eb" radius={[12, 12, 4, 4]} />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="workouts"
            name={labels.workoutCount}
            stroke="#16a34a"
            strokeWidth={3}
            dot={{ r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
