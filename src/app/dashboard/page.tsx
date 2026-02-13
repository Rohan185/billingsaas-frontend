"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import dynamic from "next/dynamic";

/* Lazy-load chart components to avoid SSR issues with recharts */
const RevenueChart = dynamic(() => import("@/components/charts/RevenueChart"), { ssr: false });
const TopProductsChart = dynamic(() => import("@/components/charts/TopProductsChart"), { ssr: false });

interface RevenuePt { date: string; revenue: number }
interface TopProduct { product: string; qty_sold: number; revenue: number }
interface LowStock { products: { id: string; name: string; stock: number; unit: string }[]; raw_materials: { id: string; name: string; stock: number; unit: string; threshold: number }[] }
interface ProdSummary { total_units_produced: number; total_production_cost: number; total_batches: number; period: string }
interface ProfitSummary { revenue: number; purchase_cost: number; production_cost: number; total_expenses: number; gross_profit: number; period: string }

export default function DashboardPage() {
    const { token } = useAuth();

    const [revenue, setRevenue] = useState<RevenuePt[]>([]);
    const [topProd, setTopProd] = useState<TopProduct[]>([]);
    const [lowStock, setLowStock] = useState<LowStock | null>(null);
    const [prodSum, setProdSum] = useState<ProdSummary | null>(null);
    const [profitSum, setProfitSum] = useState<ProfitSummary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token) return;
        Promise.all([
            api<RevenuePt[]>("/api/analytics/revenue-trend", { token }),
            api<TopProduct[]>("/api/analytics/top-products", { token }),
            api<LowStock>("/api/analytics/low-stock", { token }),
            api<ProdSummary>("/api/analytics/production-summary", { token }),
            api<ProfitSummary>("/api/analytics/profit-summary", { token }),
        ])
            .then(([r, t, l, ps, pr]) => { setRevenue(r); setTopProd(t); setLowStock(l); setProdSum(ps); setProfitSum(pr); })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [token]);

    const inr = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    if (loading) {
        return <div className="loading-screen"><div className="loading-spinner" /><span>Loading analytics…</span></div>;
    }

    return (
        <div>
            <div className="page-header">
                <h2>📊 Dashboard</h2>
            </div>

            {/* ── Profit & Production Summary ── */}
            <div className="dashboard-grid-4" style={{ marginBottom: 24 }}>
                {profitSum && (
                    <>
                        <div className="stat-card">
                            <div className="stat-label">Revenue</div>
                            <div className="stat-value" style={{ color: "var(--primary)" }}>{inr(profitSum.revenue)}</div>
                            <div className="stat-period">{profitSum.period}</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Total Expenses</div>
                            <div className="stat-value" style={{ color: "var(--warning)" }}>{inr(profitSum.total_expenses)}</div>
                            <div className="stat-period">Purchase + Production</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Gross Profit</div>
                            <div className="stat-value" style={{ color: profitSum.gross_profit >= 0 ? "var(--success)" : "var(--danger)" }}>
                                {inr(profitSum.gross_profit)}
                            </div>
                            <div className="stat-period">{profitSum.period}</div>
                        </div>
                    </>
                )}
                {prodSum && (
                    <div className="stat-card">
                        <div className="stat-label">Production</div>
                        <div className="stat-value" style={{ color: "var(--text-heading)" }}>{prodSum.total_units_produced.toLocaleString()}</div>
                        <div className="stat-period">{prodSum.total_batches} batch{prodSum.total_batches !== 1 ? "es" : ""} · {inr(prodSum.total_production_cost)} cost</div>
                    </div>
                )}
            </div>

            {/* ── Charts Row ── */}
            <div className="dashboard-grid-2" style={{ marginBottom: 24 }}>
                <div className="card chart-card">
                    <div className="chart-card__header">
                        <h3 className="chart-card__title">Revenue Trend</h3>
                        <span className="chart-card__subtitle">Last 30 days</span>
                    </div>
                    <RevenueChart data={revenue} />
                </div>

                <div className="card chart-card">
                    <div className="chart-card__header">
                        <h3 className="chart-card__title">Top Products</h3>
                        <span className="chart-card__subtitle">By quantity sold</span>
                    </div>
                    <TopProductsChart data={topProd} />
                </div>
            </div>

            {/* ── Profit Breakdown ── */}
            {profitSum && (
                <div className="card" style={{ marginBottom: 24, padding: 0, overflow: "hidden" }}>
                    <div style={{ padding: "18px 24px 14px" }}>
                        <h3 className="chart-card__title">💰 Profit Breakdown</h3>
                        <span className="chart-card__subtitle">{profitSum.period}</span>
                    </div>
                    <div className="table-container">
                        <table>
                            <tbody>
                                <tr><td style={{ fontWeight: 500 }}>Sales Revenue</td><td style={{ textAlign: "right", fontWeight: 600, color: "var(--primary)" }}>{inr(profitSum.revenue)}</td></tr>
                                <tr><td style={{ fontWeight: 500 }}>Purchase Cost</td><td style={{ textAlign: "right", color: "var(--warning)" }}>– {inr(profitSum.purchase_cost)}</td></tr>
                                <tr><td style={{ fontWeight: 500 }}>Production Cost</td><td style={{ textAlign: "right", color: "var(--warning)" }}>– {inr(profitSum.production_cost)}</td></tr>
                                <tr style={{ background: "rgba(255,255,255,0.02)" }}>
                                    <td style={{ fontWeight: 700 }}>Gross Profit</td>
                                    <td style={{ textAlign: "right", fontWeight: 700, fontSize: "15px", color: profitSum.gross_profit >= 0 ? "var(--success)" : "var(--danger)" }}>
                                        {inr(profitSum.gross_profit)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ── Low Stock Alerts ── */}
            {lowStock && (lowStock.products.length > 0 || lowStock.raw_materials.length > 0) && (
                <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                    <div style={{ padding: "18px 24px 14px" }}>
                        <h3 className="chart-card__title">⚠️ Low Stock Alerts</h3>
                    </div>
                    <div className="table-container">
                        <table>
                            <thead><tr><th>Item</th><th>Type</th><th>Stock</th><th>Unit</th></tr></thead>
                            <tbody>
                                {lowStock.raw_materials.map((r) => (
                                    <tr key={`rm-${r.id}`}>
                                        <td style={{ fontWeight: 500 }}>{r.name}</td>
                                        <td><span className="badge badge-warning">Raw Material</span></td>
                                        <td><span className="badge badge-danger">{r.stock}</span></td>
                                        <td style={{ color: "var(--text-muted)" }}>{r.unit}</td>
                                    </tr>
                                ))}
                                {lowStock.products.map((p) => (
                                    <tr key={`pr-${p.id}`}>
                                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                                        <td><span className="badge badge-primary">Product</span></td>
                                        <td><span className="badge badge-danger">{p.stock}</span></td>
                                        <td style={{ color: "var(--text-muted)" }}>{p.unit}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
