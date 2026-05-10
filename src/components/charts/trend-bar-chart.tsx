"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function TrendBarChart({
  data,
  label = "Calories",
}: {
  data: Array<{ date: string; calories: number; count?: number }>;
  label?: string;
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.18)" vertical={false} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={10} fontSize={12} />
          <YAxis tickLine={false} axisLine={false} width={42} fontSize={12} />
          <Tooltip
            cursor={{ fill: "rgba(59,130,246,0.08)" }}
            contentStyle={{
              borderRadius: 16,
              border: "1px solid rgba(148,163,184,0.18)",
              boxShadow: "0 12px 34px rgba(15,23,42,0.14)",
            }}
          />
          <Bar dataKey="calories" name={label} radius={[14, 14, 4, 4]}>
            {data.map((entry, index) => (
              <Cell
                key={`${entry.date}-${index}`}
                fill={index % 2 === 0 ? "#2563eb" : "#16a34a"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
