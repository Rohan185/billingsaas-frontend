"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

interface NavGroup {
    label: string;
    items: { href: string; label: string; icon: string }[];
}

const navGroups: NavGroup[] = [
    {
        label: "Overview",
        items: [
            { href: "/dashboard", label: "Dashboard", icon: "📊" },
        ],
    },
    {
        label: "Inventory",
        items: [
            { href: "/dashboard/raw-materials", label: "Raw Materials", icon: "🧱" },
            { href: "/dashboard/products", label: "Products", icon: "📦" },
            { href: "/dashboard/stock-history", label: "Stock History", icon: "📋" },
        ],
    },
    {
        label: "Manufacturing",
        items: [
            { href: "/dashboard/production", label: "Production", icon: "🏭" },
            { href: "/dashboard/purchases", label: "Purchases", icon: "🛒" },
        ],
    },
    {
        label: "Sales & Vendors",
        items: [
            { href: "/dashboard/invoices", label: "Invoices", icon: "🧾" },
            { href: "/dashboard/customers", label: "Customers", icon: "👥" },
            { href: "/dashboard/suppliers", label: "Suppliers", icon: "🤝" },
        ],
    },
];

export default function Sidebar() {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);

    return (
        <aside className={`sidebar ${collapsed ? "sidebar--collapsed" : ""}`}>
            {/* Brand */}
            <div className="sidebar-brand">
                <div className="sidebar-brand__logo">💰</div>
                {!collapsed && <span className="sidebar-brand__text">BillingSaaS</span>}
                <button
                    className="sidebar-toggle"
                    onClick={() => setCollapsed(!collapsed)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    {collapsed ? "›" : "‹"}
                </button>
            </div>

            {/* Navigation */}
            <nav className="sidebar-nav">
                {navGroups.map((group) => (
                    <div key={group.label} className="sidebar-group">
                        {!collapsed && (
                            <div className="sidebar-group__label">{group.label}</div>
                        )}
                        {group.items.map((item) => {
                            const isActive =
                                item.href === "/dashboard"
                                    ? pathname === "/dashboard"
                                    : pathname.startsWith(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`sidebar-item ${isActive ? "sidebar-item--active" : ""}`}
                                    title={collapsed ? item.label : undefined}
                                >
                                    <span className="sidebar-item__icon">{item.icon}</span>
                                    {!collapsed && (
                                        <span className="sidebar-item__label">{item.label}</span>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                ))}
            </nav>
        </aside>
    );
}
