const API_BASE_URL = "http://localhost:8080/api";

export async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("stockwise_token");

    const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
    };

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });
    } catch {
        throw new Error(
            "Cannot connect to StockWise backend. Check that the backend is running on port 8080."
        );
    }

    if (response.status === 204) return null;

    const contentType = response.headers.get("content-type");
    const data = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        const message =
            typeof data === "object" && data !== null
                ? data.error || data.message || "Request failed"
                : data || "Request failed";

        throw new Error(message);
    }

    return data;
}

const createCrudApi = (resource) => ({
    getAll: (search = "") =>
        apiRequest(
            `/${resource}${search ? `?search=${encodeURIComponent(search)}` : ""}`
        ),

    getById: (id) => apiRequest(`/${resource}/${id}`),

    create: (payload) =>
        apiRequest(`/${resource}`, {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    update: (id, payload) =>
        apiRequest(`/${resource}/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }),

    delete: (id) =>
        apiRequest(`/${resource}/${id}`, {
            method: "DELETE",
        }),
});

// AUTHENTICATION
export const authApi = {
    login: (credentials) =>
        apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify(credentials),
        }),
};

// DASHBOARD
export const dashboardApi = {
    getSummary: () => apiRequest("/dashboard"),
};

// PRODUCTS
export const productApi = {
    ...createCrudApi("products"),
    deactivate: (id) =>
        apiRequest(`/products/${id}`, {
            method: "DELETE",
        }),
};

// MASTER DATA
export const categoryApi = createCrudApi("categories");

export const supplierApi = {
    ...createCrudApi("suppliers"),
    deactivate: (id) =>
        apiRequest(`/suppliers/${id}`, {
            method: "DELETE",
        }),
};

export const customerApi = {
    ...createCrudApi("customers"),
    deactivate: (id) =>
        apiRequest(`/customers/${id}`, {
            method: "DELETE",
        }),
};

export const warehouseApi = {
    ...createCrudApi("warehouses"),
    deactivate: (id) =>
        apiRequest(`/warehouses/${id}`, {
            method: "DELETE",
        }),
};

// INVENTORY
export const inventoryApi = createCrudApi("inventory");

// STOCK MOVEMENTS
export const stockMovementApi = {
    getAll: (filters = {}) => {
        const params = new URLSearchParams();

        if (filters.productId) {
            params.append("productId", filters.productId);
        }

        if (filters.warehouseId) {
            params.append("warehouseId", filters.warehouseId);
        }

        if (filters.movementType) {
            params.append("movementType", filters.movementType);
        }

        const query = params.toString();

        return apiRequest(`/stock-movements${query ? `?${query}` : ""}`);
    },

    getById: (id) => apiRequest(`/stock-movements/${id}`),

    stockIn: (payload) =>
        apiRequest("/stock-movements/in", {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    stockOut: (payload) =>
        apiRequest("/stock-movements/out", {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    transfer: (payload) =>
        apiRequest("/stock-movements/transfer", {
            method: "POST",
            body: JSON.stringify(payload),
        }),
};

// PURCHASE ORDERS
export const purchaseOrderApi = {
    getAll: (filters = {}) => {
        const params = new URLSearchParams();

        if (filters.status) params.append("status", filters.status);
        if (filters.search) params.append("search", filters.search);

        const query = params.toString();

        return apiRequest(`/purchase-orders${query ? `?${query}` : ""}`);
    },

    getById: (id) => apiRequest(`/purchase-orders/${id}`),

    create: (payload) =>
        apiRequest("/purchase-orders", {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    update: (id, payload) =>
        apiRequest(`/purchase-orders/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }),

    approve: (id, approvedBy) =>
        apiRequest(`/purchase-orders/${id}/approve?approvedBy=${approvedBy}`, {
            method: "PATCH",
        }),

    cancel: (id) =>
        apiRequest(`/purchase-orders/${id}/cancel`, {
            method: "PATCH",
        }),
};

// GOODS RECEIPTS
export const goodsReceiptApi = {
    create: (purchaseOrderId, payload) =>
        apiRequest(`/purchase-orders/${purchaseOrderId}/receipts`, {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    getAll: (purchaseOrderId) =>
        apiRequest(`/purchase-orders/${purchaseOrderId}/receipts`),

    getById: (id) => apiRequest(`/goods-receipts/${id}`),
};

// SALES ORDERS
export const salesOrderApi = {
    getAll: (filters = {}) => {
        const params = new URLSearchParams();

        if (filters.status) params.append("status", filters.status);
        if (filters.search) params.append("search", filters.search);

        const query = params.toString();

        return apiRequest(`/sales-orders${query ? `?${query}` : ""}`);
    },

    getById: (id) => apiRequest(`/sales-orders/${id}`),

    create: (payload) =>
        apiRequest("/sales-orders", {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    update: (id, payload) =>
        apiRequest(`/sales-orders/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }),

    confirm: (id, confirmedBy) =>
        apiRequest(`/sales-orders/${id}/confirm?confirmedBy=${confirmedBy}`, {
            method: "PATCH",
        }),

    cancel: (id, cancelledBy) =>
        apiRequest(`/sales-orders/${id}/cancel?cancelledBy=${cancelledBy}`, {
            method: "PATCH",
        }),
};

// REPORTS
export const reportApi = {
    lowStock: () => apiRequest("/reports/low-stock"),
    inventoryValuation: () => apiRequest("/reports/inventory-valuation"),
    warehouseStock: () => apiRequest("/reports/warehouse-stock"),
    movementSummary: () => apiRequest("/reports/stock-movements/summary"),
    recentMovements: () => apiRequest("/reports/stock-movements/recent"),
    purchaseOrderSummary: () => apiRequest("/reports/purchase-orders/summary"),
    salesOrderSummary: () => apiRequest("/reports/sales-orders/summary"),
};

// USER MANAGEMENT
export const userApi = {
    getAll: () => apiRequest("/users"),
    getById: (id) => apiRequest(`/users/${id}`),

    create: (payload) =>
        apiRequest("/users", {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    update: (id, payload) =>
        apiRequest(`/users/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }),

    updateStatus: (id, active) =>
        apiRequest(`/users/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ active }),
        }),

    updatePassword: (id, password) =>
        apiRequest(`/users/${id}/password`, {
            method: "PATCH",
            body: JSON.stringify({ password }),
        }),
};
