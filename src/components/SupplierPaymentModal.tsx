"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

interface UnpaidPurchase {
    id: string;
    purchase_number: string;
    total_amount: number;
    status: string;
}

interface Props {
    supplierId: string;
    supplierName: string;
    unpaidPurchases: UnpaidPurchase[];
    onClose: () => void;
    onSuccess: () => void;
}

export default function SupplierPaymentModal({ supplierId, supplierName, unpaidPurchases, onClose, onSuccess }: Props) {
    const { token } = useAuth();
    const [purchaseId, setPurchaseId] = useState("");
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState("bank");
    const [notes, setNotes] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const selected = unpaidPurchases.find((p) => p.id === purchaseId);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setError("");
        setSaving(true);
        try {
            await api("/api/payments/pay", {
                method: "POST",
                token,
                body: {
                    supplier_id: supplierId,
                    purchase_id: purchaseId || undefined,
                    amount: parseFloat(amount),
                    payment_method: method,
                    notes: notes || undefined,
                },
            });
            onSuccess();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Payment failed");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>💳 Make Payment</h3>
                    <button className="btn-ghost" onClick={onClose}>✕</button>
                </div>
                <div className="modal-subheader">Paying to <strong>{supplierName}</strong></div>
                <form className="modal-body" onSubmit={handleSubmit}>
                    {error && <div className="error-alert">{error}</div>}

                    <div>
                        <label className="label">Against Purchase (optional)</label>
                        <select
                            className="input"
                            value={purchaseId}
                            onChange={(e) => setPurchaseId(e.target.value)}
                        >
                            <option value="">General payment (no specific purchase)</option>
                            {unpaidPurchases.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.purchase_number} — ₹{p.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} ({p.status})
                                </option>
                            ))}
                        </select>
                    </div>

                    {selected && (
                        <div className="payment-invoice-hint">
                            Purchase <strong>{selected.purchase_number}</strong> — Total: ₹
                            {selected.total_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} · Status: {selected.status}
                        </div>
                    )}

                    <div>
                        <label className="label">Amount (₹) *</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            className="input"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            required
                            placeholder="Enter payment amount"
                        />
                    </div>

                    <div>
                        <label className="label">Payment Method</label>
                        <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
                            <option value="bank">Bank Transfer</option>
                            <option value="cash">Cash</option>
                            <option value="upi">UPI</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <div>
                        <label className="label">Notes</label>
                        <input
                            className="input"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Optional notes"
                        />
                    </div>

                    <button type="submit" className="btn btn-primary" disabled={saving} style={{ width: "100%", marginTop: 4 }}>
                        {saving ? "Processing..." : "Confirm Payment"}
                    </button>
                </form>
            </div>
        </div>
    );
}
