import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Boxes, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "../context/useAuth";

export default function Login() {
    const { user, login, loading } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");

    if (user) return <Navigate to="/dashboard" replace />;

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        try {
            await login(email.trim(), password);
            navigate("/dashboard", { replace: true });
        } catch (err) {
            setError(err.message || "Unable to sign in. Please try again.");
        }
    }

    return (
        <main className="login-page">
            <section className="login-brand-panel">
                <div className="brand-logo">
                    <Boxes size={30} />
                    <span>StockWise</span>
                </div>

                <div className="brand-message">
                    <span className="eyebrow">INVENTORY & PROCUREMENT</span>
                    <h1>Take control of your inventory.</h1>
                    <p>
                        A unified workspace for inventory, procurement,
                        warehouse operations and sales management.
                    </p>
                </div>

                <div className="brand-footer">
                    Intelligent inventory management
                </div>
            </section>

            <section className="login-form-panel">
                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="mobile-brand">
                        <Boxes size={28} />
                        <span>StockWise</span>
                    </div>

                    <span className="eyebrow">WELCOME BACK</span>
                    <h2>Sign in to your account</h2>
                    <p className="muted">
                        Enter your account details to continue.
                    </p>

                    {error && (
                        <div className="error-message" role="alert">
                            {error}
                        </div>
                    )}

                    <label htmlFor="email">Email address</label>
                    <div className="input-with-icon">
                        <Mail size={18} />
                        <input
                            id="email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="username"
                            required
                        />
                    </div>

                    <label htmlFor="password">Password</label>
                    <div className="input-with-icon">
                        <LockKeyhole size={18} />
                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>

                    <button className="login-button" type="submit" disabled={loading}>
                        {loading ? "Signing in..." : "Sign in"}
                    </button>

                    <p className="login-note">
                        Access is managed by your StockWise administrator.
                    </p>
                </form>
            </section>
        </main>
    );
}
