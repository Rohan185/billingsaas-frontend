"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getProducts, getInvoices, createInvoice, Product, Invoice } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

async function downloadPdf(invoiceId: string, invoiceNumber: string, token: string) {
    const res = await fetch(`${API_BASE}/api/invoices/${invoiceId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) { alert("Failed to generate PDF"); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

interface LineItem { product_id: string; quantity: string; }

export default function InvoicesPage() {
    const { token } = useAuth();
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });
    const [taxPercent, setTaxPercent] = useState("0");
    const [discount, setDiscount] = useState("0");
    const [items, setItems] = useState<LineItem[]>([{ product_id: "", quantity: "" }]);

    const load = () => {
        if (!token) return;
        Promise.all([getInvoices(token), getProducts(token)])
            .then(([inv, prod]) => { setInvoices(inv); setProducts(prod); })
            .catch(console.error).finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, [token]); // eslint-disable-line

    const addItem = () => setItems([...items, { product_id: "", quantity: "" }]);
    const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
    const updateItem = (i: number, field: keyof LineItem, val: string) =>
        setItems(items.map((item, idx) => (idx === i ? { ...item, [field]: val } : item)));

    const subtotal = items.reduce((sum, it) => {
        const prod = products.find(p => p.id === it.product_id);
        return sum + (prod ? prod.price * (parseFloat(it.quantity) || 0) : 0);
    }, 0);
    const taxAmt = subtotal * (parseFloat(taxPercent) || 0) / 100;
    const total = subtotal + taxAmt - (parseFloat(discount) || 0);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setError(""); setSaving(true);
        try {
            await createInvoice(token, {
                customer_name: customer.name,
                customer_email: customer.email || undefined,
                customer_phone: customer.phone || undefined,
                tax_percent: parseFloat(taxPercent) || 0,
                discount: parseFloat(discount) || 0,
                items: items.filter(i => i.product_id).map(i => ({ product_id: i.product_id, quantity: parseInt(i.quantity) })),
            });
            setShowForm(false);
            setCustomer({ name: "", email: "", phone: "" });
            setTaxPercent("0"); setDiscount("0");
            setItems([{ product_id: "", quantity: "" }]);
            load();
        } catch (err: unknown) { setError(err instanceof Error ? err.message : "Failed"); }
        finally { setSaving(false); }
    };

    const statusBadge = (s: string) => {
        if (s === "paid") return "badge badge-success";
        if (s === "cancelled") return "badge badge-danger";
        return "badge badge-warning";
    };

    return (
        <div>
            <div className="page-header">
                <h2>🧾 Invoices</h2>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                    {showForm ? "✕ Cancel" : "+ New Invoice"}
                </button>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: "20px" }}>
                    <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: "16px" }}>Create Invoice</h3>
                    {error && <div className="error-alert">{error}</div>}
                    <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div><label className="label">Customer Name *</label><input className="input" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} required /></div>
                            <div><label className="label">Email</label><input type="email" className="input" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} /></div>
                            <div><label className="label">Phone</label><input className="input" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} /></div>
                        </div>

                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                <label className="label" style={{ margin: 0 }}>Products</label>
                                <button type="button" className="btn btn-outline btn-sm" onClick={addItem}>+ Add line</button>
                            </div>
                            {items.map((item, i) => (
                                <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center" }}>
                                    <select className="input" style={{ flex: 2 }} value={item.product_id} onChange={(e) => updateItem(i, "product_id", e.target.value)} required>
                                        <option value="">Select product</option>
                                        {products.map(p => <option key={p.id} value={p.id}>{p.name} — ₹{p.price} (Stock: {p.stock})</option>)}
                                    </select>
                                    <input type="number" min="1" className="input" style={{ flex: 1 }} placeholder="Qty" value={item.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} required />
                                    <div style={{ width: "100px", textAlign: "right", fontSize: "13px", color: "var(--text-muted)" }}>
                                        {(() => { const p = products.find(pr => pr.id === item.product_id); return p ? `₹${(p.price * (parseFloat(item.quantity) || 0)).toLocaleString("en-IN")}` : "—"; })()}
                                    </div>
                                    {items.length > 1 && <button type="button" className="btn-ghost btn-sm" style={{ color: "var(--danger)" }} onClick={() => removeItem(i)}>✕</button>}
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div><label className="label">Tax %</label><input type="number" step="0.01" className="input" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} /></div>
                            <div><label className="label">Discount (₹)</label><input type="number" step="0.01" className="input" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
                            <div style={{ display: "flex", alignItems: "flex-end" }}>
                                <div style={{ fontSize: "16px", fontWeight: 700 }}>
                                    Total: <span style={{ color: "var(--success)" }}>₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                                </div>
                            </div>
                        </div>

                        <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={saving}>{saving ? "Creating..." : "Create Invoice"}</button>
                    </form>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {loading ? (
                    <div className="empty-state"><div className="empty-state__text">Loading...</div></div>
                ) : invoices.length === 0 ? (
                    <div className="empty-state"><div className="empty-state__icon">🧾</div><div className="empty-state__text">No invoices yet</div></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead><tr><th>Invoice #</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th></th></tr></thead>
                            <tbody>
                                {invoices.map((inv) => (
                                    <tr key={inv.id}>
                                        <td style={{ fontWeight: 500, color: "var(--primary)" }}>{inv.invoice_number}</td>
                                        <td style={{ fontWeight: 500 }}>{inv.customer_name}</td>
                                        <td style={{ color: "var(--text-muted)" }}>{inv.items.length} item{inv.items.length !== 1 ? "s" : ""}</td>
                                        <td style={{ fontWeight: 500 }}>₹{inv.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                                        <td><span className={statusBadge(inv.status)}>{inv.status}</span></td>
                                        <td style={{ color: "var(--text-muted)", fontSize: "12px" }}>{new Date(inv.created_at).toLocaleDateString("en-IN")}</td>
                                        <td>
                                            <button
                                                className="btn-ghost btn-sm"
                                                title="Download PDF"
                                                style={{ fontSize: 13, whiteSpace: "nowrap" }}
                                                onClick={() => token && downloadPdf(inv.id, inv.invoice_number, token)}
                                            >
                                                📄 PDF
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
