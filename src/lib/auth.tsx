"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { getMe } from "@/lib/api";

interface User {
    id: string;
    company_id: string;
    email: string;
    full_name: string;
    role: string;
}

interface AuthCtx {
    user: User | null;
    token: string | null;
    setAuth: (token: string) => void;
    logout: () => void;
    loading: boolean;
}

const AuthContext = createContext<AuthCtx>({
    user: null,
    token: null,
    setAuth: () => { },
    logout: () => { },
    loading: true,
});

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const saved = localStorage.getItem("token");
        if (saved) {
            setToken(saved);
            getMe(saved)
                .then(setUser)
                .catch(() => {
                    localStorage.removeItem("token");
                    setToken(null);
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const setAuth = (newToken: string) => {
        localStorage.setItem("token", newToken);
        setToken(newToken);
        getMe(newToken).then(setUser);
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, setAuth, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
