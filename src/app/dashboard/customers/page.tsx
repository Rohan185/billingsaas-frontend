"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";

interface CustomerRow {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    total_invoiced: number;
    total_paid: number;
    outstanding: number;
}

export default function CustomersPage() {
    const { token } = useAuth();
    const router = useRouter();
    const [customers, setCustomers] = useState<CustomerRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
    const [error, setError] = useState("");

    const load = () => {
        if (!token) return;
        api<CustomerRow[]>("/api/customers/", { token }).then(setCustomers).catch(console.error).finally(() => setLoading(false));
    };
    useEffect(load, [token]);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        try {
            await api("/api/customers/", { method: "POST", token: token!, body: form });
            setShowForm(false);
            setForm({ name: "", phone: "", email: "", address: "" });
            setLoading(true);
            load();
        } catch (err: any) {
            setError(err.message || "Failed to create customer");
        }
    };

    const inr = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    if (loading) {
        return <div className="loading-screen"><div className="loading-spinner" /><span>Loading customers…</span></div>;
    }

    return (
        <div>
            <div className="page-header">
                <h2>👥 Customers</h2>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "+ New Customer"}</button>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: 24 }}>
                    <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        <div>
                            <label className="label">Name *</label>
                            <input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Customer name" />
                        </div>
                        <div>
                            <label className="label">Phone</label>
                            <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" />
                        </div>
                        <div>
                            <label className="label">Email</label>
                            <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email address" />
                        </div>
                        <div>
                            <label className="label">Address</label>
                            <input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Address" />
                        </div>
                        {error && <div className="error-alert" style={{ gridColumn: "1 / -1" }}>{error}</div>}
                        <div style={{ gridColumn: "1 / -1" }}>
                            <button className="btn btn-primary" type="submit">Create Customer</button>
                        </div>
                    </form>
                </div>
            )}

            {customers.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state__icon">👥</div>
                        <div className="empty-state__text">No customers yet. Create your first customer to get started.</div>
                    </div>
                </div>
            ) : (
                <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Contact</th>
                                    <th style={{ textAlign: "right" }}>Invoiced</th>
                                    <th style={{ textAlign: "right" }}>Paid</th>
                                    <th style={{ textAlign: "right" }}>Outstanding</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.map(c => (
                                    <tr key={c.id} style={{ cursor: "pointer" }} onClick={() => router.push(`/dashboard/customers/${c.id}`)}>
                                        <td style={{ fontWeight: 600 }}>{c.name}</td>
                                        <td style={{ color: "var(--text-secondary)" }}>
                                            {c.phone || c.email || "—"}
                                        </td>
                                        <td style={{ textAlign: "right", fontWeight: 500 }}>{inr(c.total_invoiced)}</td>
                                        <td style={{ textAlign: "right", fontWeight: 500, color: "var(--success)" }}>{inr(c.total_paid)}</td>
                                        <td style={{ textAlign: "right" }}>
                                            {c.outstanding > 0 ? (
                                                <span className="badge badge-danger">{inr(c.outstanding)}</span>
                                            ) : (
                                                <span className="badge badge-success">Settled</span>
                                            )}
                                        </td>
                                        <td>
                                            <button className="btn btn-outline btn-sm" onClick={e => { e.stopPropagation(); router.push(`/dashboard/customers/${c.id}`); }}>
                                                View Ledger →
                                            </button>
                                        </td>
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
