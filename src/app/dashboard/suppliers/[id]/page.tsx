"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useParams, useRouter } from "next/navigation";
import SupplierPaymentModal from "@/components/SupplierPaymentModal";

interface Transaction {
    date: string;
    type: string;
    reference: string;
    purchase_id: string | null;
    debit: number;
    credit: number;
    running_balance: number;
}

interface UnpaidPurchase {
    id: string;
    purchase_number: string;
    total_amount: number;
    status: string;
}

interface LedgerData {
    supplier: { id: string; name: string; phone: string | null; email: string | null };
    summary: { total_purchased: number; total_paid: number; total_refunded: number; outstanding: number };
    transactions: Transaction[];
    unpaid_purchases: UnpaidPurchase[];
}

export default function SupplierLedgerPage() {
    const { token } = useAuth();
    const params = useParams();
    const router = useRouter();
    const supplierId = params.id as string;

    const [data, setData] = useState<LedgerData | null>(null);
    const [loading, setLoading] = useState(true);
    const [showPayment, setShowPayment] = useState(false);

    const load = useCallback(() => {
        if (!token || !supplierId) return;
        setLoading(true);
        api<LedgerData>(`/api/ledger/supplier/${supplierId}`, { token })
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [token, supplierId]);

    useEffect(load, [load]);

    const inr = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

    if (loading) {
        return <div className="loading-screen"><div className="loading-spinner" /><span>Loading ledger…</span></div>;
    }
    if (!data) {
        return <div className="card"><div className="empty-state"><div className="empty-state__icon">⚠️</div><div className="empty-state__text">Supplier not found.</div></div></div>;
    }

    const { supplier, summary, transactions, unpaid_purchases } = data;

    return (
        <div>
            <div className="page-header">
                <div>
                    <button className="btn-ghost" onClick={() => router.push("/dashboard/suppliers")} style={{ marginBottom: 8 }}>← Back to Suppliers</button>
                    <h2>🏭 {supplier.name}</h2>
                    {(supplier.phone || supplier.email) && (
                        <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 4 }}>
                            {supplier.phone}{supplier.phone && supplier.email && " · "}{supplier.email}
                        </div>
                    )}
                </div>
                <button className="btn btn-primary" onClick={() => setShowPayment(true)}>💳 Make Payment</button>
            </div>

            {/* ── Summary Cards ── */}
            <div className="dashboard-grid-4" style={{ marginBottom: 24 }}>
                <div className="stat-card">
                    <div className="stat-label">Total Purchased</div>
                    <div className="stat-value" style={{ color: "var(--primary)" }}>{inr(summary.total_purchased)}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Total Paid</div>
                    <div className="stat-value" style={{ color: "var(--success)" }}>{inr(summary.total_paid)}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Refunded</div>
                    <div className="stat-value" style={{ color: "var(--warning)" }}>{inr(summary.total_refunded)}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Outstanding</div>
                    <div className="stat-value" style={{ color: summary.outstanding > 0 ? "var(--danger)" : "var(--success)" }}>
                        {inr(summary.outstanding)}
                    </div>
                </div>
            </div>

            {/* ── Transaction Table ── */}
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ padding: "18px 24px 14px", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <h3 className="chart-card__title">Transaction History</h3>
                    <span className="chart-card__subtitle">{transactions.length} entries</span>
                </div>
                {transactions.length === 0 ? (
                    <div className="empty-state" style={{ padding: 40 }}>
                        <div className="empty-state__icon">📋</div>
                        <div className="empty-state__text">No transactions yet.</div>
                    </div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Type</th>
                                    <th>Reference</th>
                                    <th style={{ textAlign: "right" }}>Debit (₹)</th>
                                    <th style={{ textAlign: "right" }}>Credit (₹)</th>
                                    <th style={{ textAlign: "right" }}>Balance (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((t, i) => (
                                    <tr key={i}>
                                        <td style={{ whiteSpace: "nowrap" }}>{fmtDate(t.date)}</td>
                                        <td>
                                            <span className={`badge ${t.type === "purchase" ? "badge-primary" : t.type === "payment" ? "badge-success" : "badge-warning"}`}>
                                                {t.type === "purchase" ? "Purchase" : t.type === "payment" ? "Payment" : "Refund"}
                                            </span>
                                        </td>
                                        <td style={{ color: "var(--text-secondary)" }}>{t.reference}</td>
                                        <td style={{ textAlign: "right", fontWeight: 500, color: t.debit > 0 ? "var(--text)" : "var(--text-muted)" }}>
                                            {t.debit > 0 ? inr(t.debit) : "—"}
                                        </td>
                                        <td style={{ textAlign: "right", fontWeight: 500, color: t.credit > 0 ? "var(--success)" : "var(--text-muted)" }}>
                                            {t.credit > 0 ? inr(t.credit) : "—"}
                                        </td>
                                        <td style={{ textAlign: "right", fontWeight: 600, color: t.running_balance > 0 ? "var(--danger)" : "var(--success)" }}>
                                            {inr(t.running_balance)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ── Payment Modal ── */}
            {showPayment && (
                <SupplierPaymentModal
                    supplierId={supplier.id}
                    supplierName={supplier.name}
                    unpaidPurchases={unpaid_purchases}
                    onClose={() => setShowPayment(false)}
                    onSuccess={() => { setShowPayment(false); load(); }}
                />
            )}
        </div>
    );
}
