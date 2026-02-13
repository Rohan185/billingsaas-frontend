"use client";

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
} from "recharts";

interface DataPoint {
    date: string;
    revenue: number;
}

const fmt = (v: number) =>
    `₹${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0)}`;

const labelFmt = (d: string) => {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function RevenueChart({ data }: { data: DataPoint[] }) {
    if (!data.length) {
        return (
            <div className="empty-state" style={{ padding: "40px 0" }}>
                <div className="empty-state__text">No revenue data yet</div>
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                    dataKey="date"
                    tickFormatter={labelFmt}
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    axisLine={{ stroke: "#E2E8F0" }}
                    tickLine={false}
                />
                <YAxis
                    tickFormatter={fmt}
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                />
                <Tooltip<number, string>
                    contentStyle={{
                        background: "#FFFFFF",
                        border: "1px solid #E2E8F0",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#1E293B",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    formatter={(val) => [`₹${Number(val).toLocaleString("en-IN")}`, "Revenue"]}
                    labelFormatter={(label) => labelFmt(String(label))}
                />
                <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#2563EB", stroke: "#FFFFFF", strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: "#2563EB", stroke: "#FFFFFF", strokeWidth: 2 }}
                />
            </LineChart>
        </ResponsiveContainer>
    );
}
