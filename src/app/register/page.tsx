"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { register, login } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function RegisterPage() {
    const [form, setForm] = useState({ company_name: "", full_name: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { setAuth } = useAuth();
    const router = useRouter();

    const update = (field: string, val: string) => setForm((p) => ({ ...p, [field]: val }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await register(form);
            const res = await login(form.email, form.password);
            setAuth(res.access_token);
            router.push("/dashboard");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h1>Create your account</h1>
                <p className="auth-subtitle">Start managing your billing today</p>

                {error && <div className="error-alert">{error}</div>}

                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div>
                        <label className="label">Company Name</label>
                        <input className="input" value={form.company_name} onChange={(e) => update("company_name", e.target.value)} placeholder="Acme Inc." required />
                    </div>
                    <div>
                        <label className="label">Full Name</label>
                        <input className="input" value={form.full_name} onChange={(e) => update("full_name", e.target.value)} placeholder="John Doe" required />
                    </div>
                    <div>
                        <label className="label">Email</label>
                        <input type="email" className="input" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@company.com" required />
                    </div>
                    <div>
                        <label className="label">Password</label>
                        <input type="password" className="input" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="••••••••" required minLength={6} />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "10px" }} disabled={loading}>
                        {loading ? "Creating account..." : "Create Account"}
                    </button>
                </form>

                <p style={{ textAlign: "center", marginTop: "24px", fontSize: "13px", color: "var(--text-muted)" }}>
                    Already have an account?{" "}
                    <Link href="/login" style={{ color: "var(--primary)", fontWeight: 600 }}>Sign in</Link>
                </p>
            </div>
        </div>
    );
}
