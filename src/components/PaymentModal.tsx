"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

interface UnpaidInvoice {
    id: string;
    invoice_number: string;
    total: number;
    status: string;
}

interface Props {
    customerId: string;
    customerName: string;
    unpaidInvoices: UnpaidInvoice[];
    onClose: () => void;
    onSuccess: () => void;
}

export default function PaymentModal({ customerId, customerName, unpaidInvoices, onClose, onSuccess }: Props) {
    const { token } = useAuth();
    const [invoiceId, setInvoiceId] = useState(unpaidInvoices[0]?.id || "");
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState("cash");
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const selectedInvoice = unpaidInvoices.find(i => i.id === invoiceId);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        const amt = parseFloat(amount);
        if (isNaN(amt) || amt <= 0) { setError("Enter a valid amount"); return; }

        setLoading(true);
        try {
            await api("/api/payments/receive", {
                method: "POST",
                token: token!,
                body: {
                    customer_id: customerId,
                    invoice_id: invoiceId || null,
                    amount: amt,
                    payment_method: method,
                    notes: notes || null,
                },
            });
            onSuccess();
        } catch (err: any) {
            setError(err.message || "Payment failed");
        } finally {
            setLoading(false);
        }
    };

    const inr = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>💳 Receive Payment</h3>
                    <button className="btn-ghost" onClick={onClose} style={{ fontSize: 18 }}>✕</button>
                </div>
                <div className="modal-subheader">
                    From <strong>{customerName}</strong>
                </div>

                <form onSubmit={handleSubmit} className="modal-body">
                    <div>
                        <label className="label">Invoice</label>
                        <select className="input" value={invoiceId} onChange={e => setInvoiceId(e.target.value)}>
                            <option value="">— General payment (no invoice) —</option>
                            {unpaidInvoices.map(inv => (
                                <option key={inv.id} value={inv.id}>
                                    {inv.invoice_number} — {inr(inv.total)} ({inv.status})
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedInvoice && (
                        <div className="payment-invoice-hint">
                            Invoice total: <strong>{inr(selectedInvoice.total)}</strong>
                        </div>
                    )}

                    <div>
                        <label className="label">Amount (₹) *</label>
                        <input
                            className="input"
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            placeholder="0.00"
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="label">Payment Method</label>
                        <select className="input" value={method} onChange={e => setMethod(e.target.value)}>
                            <option value="cash">Cash</option>
                            <option value="bank">Bank Transfer</option>
                            <option value="upi">UPI</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <div>
                        <label className="label">Notes (optional)</label>
                        <input className="input" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Payment reference, cheque number, etc." />
                    </div>

                    {error && <div className="error-alert">{error}</div>}

                    <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: "100%", marginTop: 8 }}>
                        {loading ? "Processing…" : "Record Payment"}
                    </button>
                </form>
            </div>
        </div>
    );
}
