import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
    Boxes, LayoutDashboard, Package, Tags, Truck, Users,
    Warehouse, ClipboardList, ClipboardCheck, ArrowLeftRight, ShoppingCart,
    ShoppingBag, BarChart3, Settings, LogOut, Menu, X
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/useAuth";

const navigation = [
    { label: "Overview", path: "/dashboard", icon: LayoutDashboard, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "SALES_OFFICER"] },
    { label: "Products", path: "/products", icon: Package, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "SALES_OFFICER"] },
    { label: "Categories", path: "/categories", icon: Tags, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "SALES_OFFICER"] },
    { label: "Inventory", path: "/inventory", icon: ClipboardList, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "SALES_OFFICER"] },
    { label: "Stock Movements", path: "/stock-movements", icon: ArrowLeftRight, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "SALES_OFFICER"] },
    { label: "Warehouses", path: "/warehouses", icon: Warehouse, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "SALES_OFFICER"] },
    { label: "Suppliers", path: "/suppliers", icon: Truck, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER"] },
    { label: "Customers", path: "/customers", icon: Users, roles: ["ADMIN", "INVENTORY_MANAGER", "SALES_OFFICER"] },
    { label: "Purchase Orders", path: "/purchase-orders", icon: ShoppingCart, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER"] },
    { label: "Goods Receipts", path: "/goods-receipts", icon: ClipboardCheck, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER"] },
    { label: "Sales Orders", path: "/sales-orders", icon: ShoppingBag, roles: ["ADMIN", "INVENTORY_MANAGER", "SALES_OFFICER"] },
    { label: "Reports", path: "/reports", icon: BarChart3, roles: ["ADMIN", "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "SALES_OFFICER"] },
    { label: "User Management", path: "/users", icon: Settings, roles: ["ADMIN"] },
];

export default function AppLayout() {
    const { user, logout } = useAuth();
    const [mobileOpen, setMobileOpen] = useState(false);
    const location = useLocation();

    const visibleNavigation = navigation.filter((item) =>
        item.roles.includes(user?.role)
    );

    const currentPage =
        navigation.find((item) => item.path === location.pathname)?.label || "StockWise";

    return (
        <div className="app-shell">
            {mobileOpen && (
                <button
                    className="sidebar-backdrop"
                    aria-label="Close navigation"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
                <div className="sidebar-brand">
                    <div className="brand-icon"><Boxes size={25} /></div>
                    <span>StockWise</span>
                    <button className="mobile-close" onClick={() => setMobileOpen(false)}>
                        <X size={20} />
                    </button>
                </div>

                <div className="sidebar-caption">WORKSPACE</div>

                <nav className="sidebar-nav">
                    {visibleNavigation.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    `nav-link ${isActive ? "nav-link-active" : ""}`
                                }
                            >
                                <Icon size={19} />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="sidebar-bottom">
                    <div className="user-profile">
                        <div className="avatar">
                            {user?.name?.charAt(0)?.toUpperCase() || "U"}
                        </div>
                        <div className="user-details">
                            <strong>{user?.name}</strong>
                            <span>{user?.role?.replaceAll("_", " ")}</span>
                        </div>
                    </div>

                    <button className="logout-button" onClick={logout}>
                        <LogOut size={18} />
                        <span>Sign out</span>
                    </button>
                </div>
            </aside>

            <div className="main-area">
                <header className="topbar">
                    <button className="mobile-menu" onClick={() => setMobileOpen(true)}>
                        <Menu size={22} />
                    </button>
                    <div>
                        <span className="topbar-label">WORKSPACE /</span>
                        <strong>{currentPage}</strong>
                    </div>
                    <div className="topbar-user">
                        <span className="status-dot" />
                        <span>{user?.name}</span>
                    </div>
                </header>

                <main className="page-content">
                    <Outlet />
                </main>

                <footer className="app-footer">
                    StockWise Inventory & Procurement Management
                </footer>
            </div>
        </div>
    );
}

