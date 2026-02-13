"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { token, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !token) router.replace("/login");
    }, [token, loading, router]);

    if (loading || !token) {
        return (
            <div className="loading-screen">
                <div className="loading-spinner" />
                <p>Loading...</p>
            </div>
        );
    }

    return (
        <div className="app-shell">
            <Sidebar />
            <div className="app-main">
                <Navbar />
                <div className="app-content">
                    {children}
                </div>
            </div>
        </div>
    );
}
