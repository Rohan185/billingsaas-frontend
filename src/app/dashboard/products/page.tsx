"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getProducts, createProduct, deleteProduct, Product } from "@/lib/api";

export default function ProductsPage() {
    const { token } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState({ name: "", price: "", stock: "", unit: "pcs", description: "" });

    const load = () => {
        if (!token) return;
        getProducts(token, search).then(setProducts).catch(console.error).finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, [token, search]); // eslint-disable-line

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setError(""); setSaving(true);
        try {
            await createProduct(token, {
                name: form.name,
                price: parseFloat(form.price),
                stock: parseInt(form.stock),
                unit: form.unit,
                description: form.description || undefined,
            });
            setForm({ name: "", price: "", stock: "", unit: "pcs", description: "" });
            setShowForm(false); load();
        } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
        finally { setSaving(false); }
    };

    const handleDelete = async (id: string) => {
        if (!token || !confirm("Delete this product?")) return;
        await deleteProduct(token, id);
        load();
    };

    return (
        <div>
            <div className="page-header">
                <h2>📦 Products</h2>
                <div style={{ display: "flex", gap: "8px" }}>
                    <input className="input" style={{ width: "220px" }} placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
                    <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                        {showForm ? "✕ Cancel" : "+ Add Product"}
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: "20px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: "16px" }}>New Product</h3>
                    {error && <div className="error-alert">{error}</div>}
                    <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                        <div><label className="label">Price (₹) *</label><input type="number" step="0.01" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
                        <div><label className="label">Stock *</label><input type="number" className="input" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required /></div>
                        <div><label className="label">Unit</label><input className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></div>
                        <div><label className="label">Description</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                        <div className="flex items-end"><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Create"}</button></div>
                    </form>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {loading ? (
                    <div className="empty-state"><div className="empty-state__text">Loading...</div></div>
                ) : products.length === 0 ? (
                    <div className="empty-state"><div className="empty-state__icon">📦</div><div className="empty-state__text">No products found</div></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead><tr><th>Name</th><th>Price</th><th>Stock</th><th>Unit</th><th>Status</th><th>Actions</th></tr></thead>
                            <tbody>
                                {products.map((p) => (
                                    <tr key={p.id}>
                                        <td style={{ fontWeight: 500 }}>{p.name}</td>
                                        <td>₹{p.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                                        <td><span className={p.stock <= 10 ? "badge badge-danger" : "badge badge-success"}>{p.stock}</span></td>
                                        <td style={{ color: "var(--text-muted)" }}>{p.unit}</td>
                                        <td><span className={p.is_active ? "badge badge-success" : "badge badge-warning"}>{p.is_active ? "Active" : "Inactive"}</span></td>
                                        <td><button className="btn-ghost btn-sm" style={{ color: "var(--danger)" }} onClick={() => handleDelete(p.id)}>Delete</button></td>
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
