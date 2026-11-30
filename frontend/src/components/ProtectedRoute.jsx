
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export default function ProtectedRoute({ allowedRoles, children }) {
    const { user } = useAuth();

    // User must be logged in
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // User must have one of the permitted roles
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    // Supports both nested routes and individual page protection
    return children ?? <Outlet />;
}
