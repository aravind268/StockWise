
import { Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Suppliers from "./pages/Suppliers";
import Customers from "./pages/Customers";
import Warehouses from "./pages/Warehouses";
import PurchaseOrders from "./pages/PurchaseOrders";
import GoodsReceipts from "./pages/GoodsReceipts";
import SalesOrders from "./pages/SalesOrders";
import Inventory from "./pages/Inventory";
import StockMovements from "./pages/StockMovements";
import Reports from "./pages/Reports";
import Users from "./pages/Users";

const ALL_ROLES = [
    "ADMIN",
    "INVENTORY_MANAGER",
    "PROCUREMENT_OFFICER",
    "SALES_OFFICER"
];

const PROCUREMENT_ROLES = [
    "ADMIN",
    "INVENTORY_MANAGER",
    "PROCUREMENT_OFFICER"
];

const SALES_ROLES = [
    "ADMIN",
    "INVENTORY_MANAGER",
    "SALES_OFFICER"
];

const SUPPLIER_ROLES = [
    "ADMIN",
    "INVENTORY_MANAGER",
    "PROCUREMENT_OFFICER"
];

const CUSTOMER_ROLES = [
    "ADMIN",
    "INVENTORY_MANAGER",
    "SALES_OFFICER"
];

function App() {
    return (
        <AuthProvider>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route element={<ProtectedRoute />}>
                    <Route element={<AppLayout />}>

                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute allowedRoles={ALL_ROLES}>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/products"
                            element={
                                <ProtectedRoute allowedRoles={ALL_ROLES}>
                                    <Products />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/categories"
                            element={
                                <ProtectedRoute allowedRoles={ALL_ROLES}>
                                    <Categories />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/suppliers"
                            element={
                                <ProtectedRoute allowedRoles={SUPPLIER_ROLES}>
                                    <Suppliers />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/customers"
                            element={
                                <ProtectedRoute allowedRoles={CUSTOMER_ROLES}>
                                    <Customers />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/warehouses"
                            element={
                                <ProtectedRoute allowedRoles={ALL_ROLES}>
                                    <Warehouses />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/purchase-orders"
                            element={
                                <ProtectedRoute allowedRoles={PROCUREMENT_ROLES}>
                                    <PurchaseOrders />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/goods-receipts"
                            element={
                                <ProtectedRoute allowedRoles={[
                                    "ADMIN",
                                    "INVENTORY_MANAGER",
                                    "PROCUREMENT_OFFICER"
                                ]}>
                                    <GoodsReceipts />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/sales-orders"
                            element={
                                <ProtectedRoute allowedRoles={SALES_ROLES}>
                                    <SalesOrders />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/inventory"
                            element={
                                <ProtectedRoute allowedRoles={ALL_ROLES}>
                                    <Inventory />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/stock-movements"
                            element={
                                <ProtectedRoute allowedRoles={ALL_ROLES}>
                                    <StockMovements />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/reports"
                            element={
                                <ProtectedRoute allowedRoles={ALL_ROLES}>
                                    <Reports />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/users"
                            element={
                                <ProtectedRoute allowedRoles={["ADMIN"]}>
                                    <Users />
                                </ProtectedRoute>
                            }
                        />

                    </Route>
                </Route>

                <Route
                    path="/"
                    element={<Navigate to="/dashboard" replace />}
                />

                <Route
                    path="*"
                    element={<Navigate to="/dashboard" replace />}
                />
            </Routes>
        </AuthProvider>
    );
}

export default App;
