"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, Product } from "@/lib/api";

interface RawMaterial { id: string; name: string; unit: string; stock_quantity: number; cost_price: number; }
interface BatchItem { id: string; raw_material_name: string; quantity_used: number; }
interface Batch { id: string; batch_number: string; finished_product_id: string; quantity_produced: number; total_cost: number; created_at: string; items: BatchItem[]; }

interface LineItem { raw_material_id: string; quantity_used: string; }

export default function ProductionPage() {
    const { token } = useAuth();
    const [batches, setBatches] = useState<Batch[]>([]);
    const [materials, setMaterials] = useState<RawMaterial[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [productId, setProductId] = useState("");
    const [qtyProduced, setQtyProduced] = useState("");
    const [items, setItems] = useState<LineItem[]>([{ raw_material_id: "", quantity_used: "" }]);

    const load = () => {
        if (!token) return;
        Promise.all([
            api<Batch[]>("/api/production/", { token }),
            api<RawMaterial[]>("/api/raw-materials/", { token }),
            api<Product[]>("/api/products/", { token }),
        ]).then(([b, m, p]) => { setBatches(b); setMaterials(m); setProducts(p); })
            .catch(console.error).finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, [token]); // eslint-disable-line

    const addItem = () => setItems([...items, { raw_material_id: "", quantity_used: "" }]);
    const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
    const updateItem = (i: number, field: keyof LineItem, val: string) =>
        setItems(items.map((item, idx) => (idx === i ? { ...item, [field]: val } : item)));

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setError(""); setSaving(true);
        try {
            await api("/api/production/", {
                method: "POST", token,
                body: {
                    finished_product_id: productId,
                    quantity_produced: parseInt(qtyProduced),
                    items: items.filter(i => i.raw_material_id).map(i => ({
                        raw_material_id: i.raw_material_id,
                        quantity_used: parseFloat(i.quantity_used),
                    })),
                },
            });
            setShowForm(false); setProductId(""); setQtyProduced("");
            setItems([{ raw_material_id: "", quantity_used: "" }]);
            load();
        } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
        finally { setSaving(false); }
    };

    return (
        <div>
            <div className="page-header">
                <h2>🏭 Production</h2>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? "✕ Cancel" : "+ New Batch"}
                </button>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: "20px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: "16px" }}>New Production Batch</h3>
                    {error && <div className="error-alert">{error}</div>}
                    <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="label">Finished Product *</label>
                                <select className="input" value={productId} onChange={(e) => setProductId(e.target.value)} required>
                                    <option value="">Select product</option>
                                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="label">Quantity to Produce *</label>
                                <input type="number" min="1" className="input" value={qtyProduced} onChange={(e) => setQtyProduced(e.target.value)} placeholder="e.g. 50" required />
                            </div>
                        </div>

                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                <label className="label" style={{ margin: 0 }}>Raw Materials Used</label>
                                <button type="button" className="btn btn-outline btn-sm" onClick={addItem}>+ Add line</button>
                            </div>
                            {items.map((item, i) => (
                                <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center" }}>
                                    <select className="input" style={{ flex: 2 }} value={item.raw_material_id} onChange={(e) => updateItem(i, "raw_material_id", e.target.value)} required>
                                        <option value="">Select material</option>
                                        {materials.map(m => <option key={m.id} value={m.id}>{m.name} — {m.stock_quantity} {m.unit} available</option>)}
                                    </select>
                                    <input type="number" step="0.01" className="input" style={{ flex: 1 }} placeholder="Qty used" value={item.quantity_used} onChange={(e) => updateItem(i, "quantity_used", e.target.value)} required />
                                    {items.length > 1 && <button type="button" className="btn-ghost btn-sm" style={{ color: "var(--danger)" }} onClick={() => removeItem(i)}>✕</button>}
                                </div>
                            ))}
                        </div>

                        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Creating..." : "Create Production Batch"}</button>
                    </form>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {loading ? (
                    <div className="empty-state"><div className="empty-state__text">Loading...</div></div>
                ) : batches.length === 0 ? (
                    <div className="empty-state"><div className="empty-state__icon">🏭</div><div className="empty-state__text">No production batches yet</div></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead><tr><th>Batch #</th><th>Product</th><th>Qty Produced</th><th>Cost</th><th>Materials</th><th>Date</th></tr></thead>
                            <tbody>
                                {batches.map((b) => {
                                    const prod = products.find(p => p.id === b.finished_product_id);
                                    return (
                                        <tr key={b.id}>
                                            <td style={{ fontWeight: 500, color: "var(--primary)" }}>{b.batch_number}</td>
                                            <td style={{ fontWeight: 500 }}>{prod?.name || "—"}</td>
                                            <td><span className="badge badge-success">{b.quantity_produced}</span></td>
                                            <td>₹{b.total_cost.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                                            <td style={{ color: "var(--text-muted)" }}>{b.items.length} item{b.items.length !== 1 ? "s" : ""}</td>
                                            <td style={{ color: "var(--text-muted)", fontSize: "12px" }}>{new Date(b.created_at).toLocaleDateString("en-IN")}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
