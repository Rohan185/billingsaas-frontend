"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

interface Movement {
    id: string;
    movement_type: string;
    quantity_change: number;
    reference_type: string;
    reference_id: string;
    notes: string | null;
    created_at: string;
    item_name: string;
    item_type: string;
}

interface MovementsResponse {
    total: number;
    skip: number;
    limit: number;
    movements: Movement[];
}

interface SelectOption {
    id: string;
    name: string;
}

const TYPE_LABELS: Record<string, string> = {
    purchase: "Purchase",
    production_in: "Production In",
    production_out: "Production Out",
    sale: "Sale",
    adjustment: "Adjustment",
};

const TYPE_COLORS: Record<string, string> = {
    purchase: "badge-primary",
    production_in: "badge-success",
    production_out: "badge-warning",
    sale: "badge-danger",
    adjustment: "badge-info",
};

export default function StockHistoryPage() {
    const { token } = useAuth();
    const [movements, setMovements] = useState<Movement[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [skip, setSkip] = useState(0);
    const LIMIT = 30;

    // Filters
    const [filterType, setFilterType] = useState("");
    const [filterProductId, setFilterProductId] = useState("");
    const [filterRawMaterialId, setFilterRawMaterialId] = useState("");

    // Dropdown data
    const [products, setProducts] = useState<SelectOption[]>([]);
    const [rawMaterials, setRawMaterials] = useState<SelectOption[]>([]);

    // Load filter options
    useEffect(() => {
        if (!token) return;
        api<SelectOption[]>("/api/products/", { token })
            .then(setProducts)
            .catch(console.error);
        api<SelectOption[]>("/api/raw-materials/", { token })
            .then(setRawMaterials)
            .catch(console.error);
    }, [token]);

    const load = useCallback(() => {
        if (!token) return;
        setLoading(true);
        const params = new URLSearchParams();
        params.set("skip", skip.toString());
        params.set("limit", LIMIT.toString());
        if (filterType) params.set("movement_type", filterType);
        if (filterProductId) params.set("product_id", filterProductId);
        if (filterRawMaterialId) params.set("raw_material_id", filterRawMaterialId);

        api<MovementsResponse>(`/api/stock-movements/all?${params}`, { token })
            .then((data) => {
                setMovements(data.movements);
                setTotal(data.total);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [token, skip, filterType, filterProductId, filterRawMaterialId]);

    useEffect(() => { setSkip(0); }, [filterType, filterProductId, filterRawMaterialId]);
    useEffect(load, [load]);

    const fmtDate = (d: string) =>
        new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

    const totalPages = Math.ceil(total / LIMIT);
    const currentPage = Math.floor(skip / LIMIT) + 1;

    return (
        <div>
            <div className="page-header">
                <h2>📋 Stock History</h2>
                <span style={{ color: "var(--text-muted)", fontSize: 13 }}>{total} movements</span>
            </div>

            {/* ── Filters ── */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
                    <div style={{ flex: 1, minWidth: 160 }}>
                        <label className="label">Movement Type</label>
                        <select className="input" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                            <option value="">All Types</option>
                            {Object.entries(TYPE_LABELS).map(([val, lbl]) => (
                                <option key={val} value={val}>{lbl}</option>
                            ))}
                        </select>
                    </div>
                    <div style={{ flex: 1, minWidth: 160 }}>
                        <label className="label">Product</label>
                        <select className="input" value={filterProductId} onChange={(e) => { setFilterProductId(e.target.value); setFilterRawMaterialId(""); }}>
                            <option value="">All Products</option>
                            {products.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                    <div style={{ flex: 1, minWidth: 160 }}>
                        <label className="label">Raw Material</label>
                        <select className="input" value={filterRawMaterialId} onChange={(e) => { setFilterRawMaterialId(e.target.value); setFilterProductId(""); }}>
                            <option value="">All Materials</option>
                            {rawMaterials.map((r) => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                        </select>
                    </div>
                    <button className="btn-ghost" onClick={() => { setFilterType(""); setFilterProductId(""); setFilterRawMaterialId(""); }}>
                        ✕ Clear
                    </button>
                </div>
            </div>

            {/* ── Table ── */}
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                {loading ? (
                    <div className="empty-state"><div className="empty-state__text">Loading...</div></div>
                ) : movements.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state__icon">📋</div>
                        <div className="empty-state__text">No stock movements found</div>
                    </div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Item</th>
                                    <th>Type</th>
                                    <th style={{ textAlign: "right" }}>Qty Change</th>
                                    <th>Reference</th>
                                    <th>Notes</th>
                                </tr>
                            </thead>
                            <tbody>
                                {movements.map((m) => (
                                    <tr key={m.id}>
                                        <td style={{ whiteSpace: "nowrap", fontSize: 12 }}>{fmtDate(m.created_at)}</td>
                                        <td>
                                            <div style={{ fontWeight: 500 }}>{m.item_name}</div>
                                            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                                                {m.item_type === "product" ? "Product" : "Raw Material"}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`badge ${TYPE_COLORS[m.movement_type] || ""}`}>
                                                {TYPE_LABELS[m.movement_type] || m.movement_type}
                                            </span>
                                        </td>
                                        <td style={{
                                            textAlign: "right",
                                            fontWeight: 600,
                                            fontVariantNumeric: "tabular-nums",
                                            color: m.quantity_change > 0 ? "var(--success)" : "var(--danger)",
                                        }}>
                                            {m.quantity_change > 0 ? "+" : ""}{m.quantity_change}
                                        </td>
                                        <td style={{ color: "var(--text-secondary)", fontSize: 12 }}>
                                            {m.reference_type}
                                        </td>
                                        <td style={{ color: "var(--text-muted)", fontSize: 12, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            {m.notes || "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* ── Pagination ── */}
                {totalPages > 1 && (
                    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, padding: 16, borderTop: "1px solid var(--border)" }}>
                        <button
                            className="btn-ghost"
                            disabled={skip === 0}
                            onClick={() => setSkip(Math.max(0, skip - LIMIT))}
                        >
                            ← Previous
                        </button>
                        <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                            Page {currentPage} of {totalPages}
                        </span>
                        <button
                            className="btn-ghost"
                            disabled={skip + LIMIT >= total}
                            onClick={() => setSkip(skip + LIMIT)}
                        >
                            Next →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
