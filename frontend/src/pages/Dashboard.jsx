import { useEffect, useState } from "react";
import {
    Package, Tags, Truck, Users, Warehouse,
    Boxes, AlertTriangle, ShoppingCart, ShoppingBag,
    RefreshCw
} from "lucide-react";
import { dashboardApi } from "../services/api";

const metrics = [
    { key: "totalProducts", label: "Total Products", icon: Package, format: "number" },
    { key: "totalCategories", label: "Categories", icon: Tags, format: "number" },
    { key: "totalSuppliers", label: "Suppliers", icon: Truck, format: "number" },
    { key: "totalCustomers", label: "Customers", icon: Users, format: "number" },
    { key: "totalWarehouses", label: "Warehouses", icon: Warehouse, format: "number" },
    { key: "totalStockQuantity", label: "Stock Quantity", icon: Boxes, format: "quantity" },
    { key: "lowStockProducts", label: "Low Stock Products", icon: AlertTriangle, format: "number" },
    { key: "pendingPurchaseOrders", label: "Pending Purchase Orders", icon: ShoppingCart, format: "number" },
    { key: "confirmedSalesOrders", label: "Confirmed Sales Orders", icon: ShoppingBag, format: "number" },
];

function currency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(value || 0));
}

function number(value) {
    return new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 3,
    }).format(Number(value || 0));
}

export default function Dashboard() {
    const [summary, setSummary] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    async function loadDashboard() {
        setLoading(true);
        setError("");

        try {
            const data = await dashboardApi.getSummary();
            setSummary(data);
        } catch (err) {
            setError(err.message || "Unable to load dashboard data.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadDashboard();
    }, []);

    return (
        <div className="dashboard-page">
            <div className="page-heading">
                <div>
                    <span className="eyebrow">BUSINESS OVERVIEW</span>
                    <h1>Dashboard</h1>
                    <p>Monitor your inventory and business operations.</p>
                </div>

                <button className="secondary-button" onClick={loadDashboard} disabled={loading}>
                    <RefreshCw size={16} className={loading ? "spin" : ""} />
                    Refresh
                </button>
            </div>

            {error && <div className="error-message">{error}</div>}

            {loading && !summary ? (
                <div className="loading-panel">Loading your dashboard...</div>
            ) : summary ? (
                <>
                    <section className="financial-grid">
                        <article className="financial-card">
                            <span>Inventory Cost Value</span>
                            <strong>{currency(summary.inventoryCostValue)}</strong>
                            <p>Total value of current inventory</p>
                        </article>

                        <article className="financial-card">
                            <span>Purchase Order Value</span>
                            <strong>{currency(summary.purchaseOrderValue)}</strong>
                            <p>Overall purchase order value</p>
                        </article>

                        <article className="financial-card">
                            <span>Sales Order Value</span>
                            <strong>{currency(summary.salesOrderValue)}</strong>
                            <p>Overall sales order value</p>
                        </article>
                    </section>

                    <section className="metrics-grid">
                        {metrics.map((metric) => {
                            const Icon = metric.icon;
                            const value = summary[metric.key];

                            return (
                                <article className="metric-card" key={metric.key}>
                                    <div className="metric-top">
                                        <span>{metric.label}</span>
                                        <div className="metric-icon"><Icon size={19} /></div>
                                    </div>
                                    <strong className="metric-value">
                                        {metric.format === "quantity" ? number(value) : number(value)}
                                    </strong>
                                </article>
                            );
                        })}
                    </section>
                </>
            ) : (
                !error && <div className="loading-panel">No dashboard data available.</div>
            )}
        </div>
    );
}
