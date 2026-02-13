"use client";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Cell,
} from "recharts";

interface DataPoint {
    product: string;
    qty_sold: number;
    revenue: number;
}

const COLORS = ["#2563EB", "#7C3AED", "#16A34A", "#D97706", "#DC2626"];

export default function TopProductsChart({ data }: { data: DataPoint[] }) {
    if (!data.length) {
        return (
            <div className="empty-state" style={{ padding: "40px 0" }}>
                <div className="empty-state__text">No sales data yet</div>
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                    dataKey="product"
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    axisLine={{ stroke: "#E2E8F0" }}
                    tickLine={false}
                />
                <YAxis
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                    allowDecimals={false}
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
                    formatter={(val, name) => {
                        if (name === "qty_sold") return [val, "Qty Sold"];
                        return [`₹${Number(val).toLocaleString("en-IN")}`, "Revenue"];
                    }}
                />
                <Bar dataKey="qty_sold" radius={[6, 6, 0, 0]} barSize={36}>
                    {data.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}
