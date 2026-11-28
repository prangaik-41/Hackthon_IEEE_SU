"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const COLORS = ["#246BFD", "#00D4FF", "#FF8A35", "#10B981", "#8B5CF6", "#F59E0B", "#EF4444", "#0B1930", "#64748B", "#14B8A6"];

export type Datum = { name: string; value: number };

export function BarChartCard({ data, height = 260, horizontal = false }: { data: Datum[]; height?: number; horizontal?: boolean }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-muted">No data yet.</p>;
  return (
    <div style={{ height }} role="img" aria-label={`Bar chart: ${data.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ left: horizontal ? 20 : 0, right: 12, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F2" />
          {horizontal ? <XAxis type="number" allowDecimals={false} fontSize={12} /> : <XAxis dataKey="name" fontSize={11} interval={0} angle={-15} textAnchor="end" height={50} />}
          {horizontal ? <YAxis type="category" dataKey="name" width={140} fontSize={11} /> : <YAxis allowDecimals={false} fontSize={12} />}
          <Tooltip cursor={{ fill: "rgba(36,107,253,0.06)" }} />
          <Bar dataKey="value" radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]}>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PieChartCard({ data, height = 260 }: { data: Datum[]; height?: number }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-muted">No data yet.</p>;
  return (
    <div style={{ height }} role="img" aria-label={`Pie chart: ${data.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="80%" paddingAngle={2}>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LineChartCard({ data, height = 240 }: { data: { date: string; value: number }[]; height?: number }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-muted">No data yet.</p>;
  return (
    <div style={{ height }} role="img" aria-label="Trend over time">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 0, right: 12, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F2" />
          <XAxis dataKey="date" fontSize={11} />
          <YAxis allowDecimals={false} fontSize={12} />
          <Tooltip />
          <Line type="monotone" dataKey="value" stroke="#246BFD" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
