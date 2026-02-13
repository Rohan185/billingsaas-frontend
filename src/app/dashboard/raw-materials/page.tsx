"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

interface RawMaterial {
    id: string; name: string; unit: string; stock_quantity: number;
    cost_price: number; low_stock_threshold: number; is_active: boolean;
}

export default function RawMaterialsPage() {
    const { token } = useAuth();
    const [items, setItems] = useState<RawMaterial[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({ name: "", unit: "kg", stock_quantity: "0", cost_price: "0", low_stock_threshold: "10" });

    const load = () => {
        if (!token) return;
        api<RawMaterial[]>("/api/raw-materials/", { token }).then(setItems).catch(console.error).finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, [token]); // eslint-disable-line

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setError(""); setSaving(true);
        try {
            await api("/api/raw-materials/", {
                method: "POST", token,
                body: { name: form.name, unit: form.unit, stock_quantity: parseFloat(form.stock_quantity), cost_price: parseFloat(form.cost_price), low_stock_threshold: parseFloat(form.low_stock_threshold) },
            });
            setForm({ name: "", unit: "kg", stock_quantity: "0", cost_price: "0", low_stock_threshold: "10" });
            setShowForm(false); load();
        } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
        finally { setSaving(false); }
    };

    const handleDelete = async (id: string) => {
        if (!token || !confirm("Delete this raw material?")) return;
        await api(`/api/raw-materials/${id}`, { method: "DELETE", token });
        load();
    };

    return (
        <div>
            <div className="page-header">
                <h2>🧱 Raw Materials</h2>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? "✕ Cancel" : "+ Add Material"}
                </button>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: "20px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: "16px" }}>New Raw Material</h3>
                    {error && <div className="error-alert">{error}</div>}
                    <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                        <div><label className="label">Unit</label><input className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></div>
                        <div><label className="label">Cost Price (₹)</label><input type="number" step="0.01" className="input" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} /></div>
                        <div><label className="label">Initial Stock</label><input type="number" step="0.01" className="input" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} /></div>
                        <div><label className="label">Low Stock Threshold</label><input type="number" step="0.01" className="input" value={form.low_stock_threshold} onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })} /></div>
                        <div className="flex items-end"><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Create"}</button></div>
                    </form>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {loading ? (
                    <div className="empty-state"><div className="empty-state__text">Loading...</div></div>
                ) : items.length === 0 ? (
                    <div className="empty-state"><div className="empty-state__icon">🧱</div><div className="empty-state__text">No raw materials yet</div></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead><tr><th>Name</th><th>Unit</th><th>Stock</th><th>Cost Price</th><th>Threshold</th><th>Actions</th></tr></thead>
                            <tbody>
                                {items.map((rm) => (
                                    <tr key={rm.id}>
                                        <td style={{ fontWeight: 500 }}>{rm.name}</td>
                                        <td style={{ color: "var(--text-muted)" }}>{rm.unit}</td>
                                        <td><span className={rm.stock_quantity <= rm.low_stock_threshold ? "badge badge-danger" : "badge badge-success"}>{rm.stock_quantity}</span></td>
                                        <td>₹{rm.cost_price.toLocaleString("en-IN")}</td>
                                        <td style={{ color: "var(--text-muted)" }}>{rm.low_stock_threshold}</td>
                                        <td><button className="btn-ghost btn-sm" style={{ color: "var(--danger)" }} onClick={() => handleDelete(rm.id)}>Delete</button></td>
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
