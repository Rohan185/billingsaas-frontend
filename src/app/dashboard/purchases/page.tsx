"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

interface RawMaterial { id: string; name: string; unit: string; cost_price: number; stock_quantity: number; }
interface Supplier { id: string; name: string; }
interface PurchaseItem { id: string; raw_material_name: string; quantity: number; cost_price: number; total: number; }
interface Purchase { id: string; purchase_number: string; supplier_id: string; total_amount: number; created_at: string; items: PurchaseItem[]; }

interface LineItem { raw_material_id: string; quantity: string; cost_price: string; }

export default function PurchasesPage() {
    const { token } = useAuth();
    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [materials, setMaterials] = useState<RawMaterial[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [supplierId, setSupplierId] = useState("");
    const [items, setItems] = useState<LineItem[]>([{ raw_material_id: "", quantity: "", cost_price: "" }]);

    const load = () => {
        if (!token) return;
        Promise.all([
            api<Purchase[]>("/api/purchases/", { token }),
            api<RawMaterial[]>("/api/raw-materials/", { token }),
            api<Supplier[]>("/api/suppliers/", { token }),
        ]).then(([p, m, s]) => { setPurchases(p); setMaterials(m); setSuppliers(s); })
            .catch(console.error).finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, [token]); // eslint-disable-line

    const addItem = () => setItems([...items, { raw_material_id: "", quantity: "", cost_price: "" }]);
    const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
    const updateItem = (i: number, field: keyof LineItem, val: string) =>
        setItems(items.map((item, idx) => (idx === i ? { ...item, [field]: val } : item)));

    const total = items.reduce((sum, it) => sum + (parseFloat(it.quantity || "0") * parseFloat(it.cost_price || "0")), 0);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setError(""); setSaving(true);
        try {
            await api("/api/purchases/", {
                method: "POST", token,
                body: {
                    supplier_id: supplierId,
                    items: items.filter(i => i.raw_material_id).map(i => ({
                        raw_material_id: i.raw_material_id,
                        quantity: parseFloat(i.quantity),
                        cost_price: parseFloat(i.cost_price),
                    })),
                },
            });
            setShowForm(false); setSupplierId("");
            setItems([{ raw_material_id: "", quantity: "", cost_price: "" }]);
            load();
        } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
        finally { setSaving(false); }
    };

    return (
        <div>
            <div className="page-header">
                <h2>🛒 Purchases</h2>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? "✕ Cancel" : "+ New Purchase"}
                </button>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: "20px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: "16px" }}>New Purchase Order</h3>
                    {error && <div className="error-alert">{error}</div>}
                    <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div>
                            <label className="label">Supplier *</label>
                            <select className="input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                                <option value="">Select supplier</option>
                                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>

                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                <label className="label" style={{ margin: 0 }}>Materials</label>
                                <button type="button" className="btn btn-outline btn-sm" onClick={addItem}>+ Add line</button>
                            </div>
                            {items.map((item, i) => (
                                <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center" }}>
                                    <select className="input" style={{ flex: 2 }} value={item.raw_material_id} onChange={(e) => updateItem(i, "raw_material_id", e.target.value)} required>
                                        <option value="">Select material</option>
                                        {materials.map(m => <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}
                                    </select>
                                    <input type="number" step="0.01" className="input" style={{ flex: 1 }} placeholder="Qty" value={item.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} required />
                                    <input type="number" step="0.01" className="input" style={{ flex: 1 }} placeholder="Cost/unit" value={item.cost_price} onChange={(e) => updateItem(i, "cost_price", e.target.value)} required />
                                    <div style={{ width: "80px", textAlign: "right", fontSize: "13px", color: "var(--text-muted)" }}>
                                        ₹{(parseFloat(item.quantity || "0") * parseFloat(item.cost_price || "0")).toLocaleString("en-IN")}
                                    </div>
                                    {items.length > 1 && <button type="button" className="btn-ghost btn-sm" style={{ color: "var(--danger)" }} onClick={() => removeItem(i)}>✕</button>}
                                </div>
                            ))}
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Creating..." : "Create Purchase"}</button>
                            <div style={{ fontSize: "16px", fontWeight: 700 }}>Total: <span style={{ color: "var(--success)" }}>₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span></div>
                        </div>
                    </form>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {loading ? (
                    <div className="empty-state"><div className="empty-state__text">Loading...</div></div>
                ) : purchases.length === 0 ? (
                    <div className="empty-state"><div className="empty-state__icon">🛒</div><div className="empty-state__text">No purchases yet</div></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead><tr><th>PO #</th><th>Items</th><th>Total</th><th>Date</th></tr></thead>
                            <tbody>
                                {purchases.map((p) => (
                                    <tr key={p.id}>
                                        <td style={{ fontWeight: 500, color: "var(--primary)" }}>{p.purchase_number}</td>
                                        <td style={{ color: "var(--text-muted)" }}>{p.items.length} item{p.items.length !== 1 ? "s" : ""}</td>
                                        <td style={{ fontWeight: 500 }}>₹{p.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                                        <td style={{ color: "var(--text-muted)", fontSize: "12px" }}>{new Date(p.created_at).toLocaleDateString("en-IN")}</td>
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
