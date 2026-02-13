"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";

interface SupplierWithBalance {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    is_active: boolean;
    total_purchased: number;
    total_paid: number;
    outstanding: number;
}

export default function SuppliersPage() {
    const { token } = useAuth();
    const router = useRouter();
    const [items, setItems] = useState<SupplierWithBalance[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });

    const load = () => {
        if (!token) return;
        api<SupplierWithBalance[]>("/api/suppliers/with-balances", { token })
            .then(setItems)
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, [token]); // eslint-disable-line

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setError(""); setSaving(true);
        try {
            await api("/api/suppliers/", {
                method: "POST", token,
                body: { name: form.name, phone: form.phone || undefined, email: form.email || undefined, address: form.address || undefined },
            });
            setForm({ name: "", phone: "", email: "", address: "" });
            setShowForm(false); load();
        } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
        finally { setSaving(false); }
    };

    const inr = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return (
        <div>
            <div className="page-header">
                <h2>🤝 Suppliers</h2>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? "✕ Cancel" : "+ Add Supplier"}
                </button>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: "20px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: "16px" }}>New Supplier</h3>
                    {error && <div className="error-alert">{error}</div>}
                    <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                        <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                        <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                        <div><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                        <div><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Create Supplier"}</button></div>
                    </form>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {loading ? (
                    <div className="empty-state"><div className="empty-state__text">Loading...</div></div>
                ) : items.length === 0 ? (
                    <div className="empty-state"><div className="empty-state__icon">🤝</div><div className="empty-state__text">No suppliers yet</div></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Supplier</th>
                                    <th>Contact</th>
                                    <th style={{ textAlign: "right" }}>Purchased</th>
                                    <th style={{ textAlign: "right" }}>Paid</th>
                                    <th style={{ textAlign: "right" }}>Outstanding</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((s) => (
                                    <tr key={s.id}>
                                        <td style={{ fontWeight: 500 }}>{s.name}</td>
                                        <td style={{ color: "var(--text-muted)" }}>
                                            {s.phone || s.email || "—"}
                                        </td>
                                        <td style={{ textAlign: "right", fontWeight: 500, color: "var(--primary)" }}>
                                            {inr(s.total_purchased)}
                                        </td>
                                        <td style={{ textAlign: "right", fontWeight: 500, color: "var(--success)" }}>
                                            {inr(s.total_paid)}
                                        </td>
                                        <td style={{
                                            textAlign: "right",
                                            fontWeight: 600,
                                            color: s.outstanding > 0 ? "var(--danger)" : "var(--success)",
                                        }}>
                                            {inr(s.outstanding)}
                                        </td>
                                        <td>
                                            <button
                                                className="btn-ghost"
                                                style={{ whiteSpace: "nowrap" }}
                                                onClick={() => router.push(`/dashboard/suppliers/${s.id}`)}
                                            >
                                                View Ledger →
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
