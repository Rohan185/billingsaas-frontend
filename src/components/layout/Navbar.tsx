"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";

export default function Navbar() {
    const { user, logout } = useAuth();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const initials = user?.full_name
        ?.split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "U";

    return (
        <header className="navbar">
            <div className="navbar__left">
                <h2 className="navbar__title">
                    {user?.full_name ? `${user.full_name}'s Workspace` : "Dashboard"}
                </h2>
            </div>

            <div className="navbar__right" ref={ref}>
                <div className="navbar__user" onClick={() => setOpen(!open)}>
                    <div className="navbar__avatar">{initials}</div>
                    <div className="navbar__user-info">
                        <div className="navbar__user-name">{user?.full_name}</div>
                        <div className="navbar__user-role">{user?.role}</div>
                    </div>
                    <span className="navbar__chevron">{open ? "▴" : "▾"}</span>
                </div>

                {open && (
                    <div className="navbar__dropdown">
                        <div className="navbar__dropdown-header">
                            <div className="navbar__dropdown-name">{user?.full_name}</div>
                            <div className="navbar__dropdown-email">{user?.email}</div>
                        </div>
                        <div className="navbar__dropdown-divider" />
                        <button className="navbar__dropdown-item" onClick={logout}>
                            🚪 Sign out
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}
