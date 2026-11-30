import { useState } from "react";
import { authApi } from "../services/api";

import { AuthContext } from "./AuthContextCore";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem("stockwise_user");
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });

    const [loading, setLoading] = useState(false);

    async function login(email, password) {
        setLoading(true);

        try {
            const response = await authApi.login({ email, password });

            if (!response?.token || !response?.user) {
                throw new Error("Invalid login response from server");
            }

            localStorage.setItem("stockwise_token", response.token);
            localStorage.setItem("stockwise_user", JSON.stringify(response.user));
            setUser(response.user);

            return response.user;
        } finally {
            setLoading(false);
        }
    }

    function logout() {
        localStorage.removeItem("stockwise_token");
        localStorage.removeItem("stockwise_user");
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

