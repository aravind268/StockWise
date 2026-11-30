
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Plus, Search, RefreshCw, Eye, Pencil, CheckCircle, XCircle, ShoppingBag, Trash2, AlertCircle
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import {
    salesOrderApi, customerApi, warehouseApi, productApi
} from "../services/api";

const money = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value || 0));

const dateText = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
};

const statusClass = (status) =>
    `so-status so-status-${String(status || "").toLowerCase()}`;

export default function SalesOrders() {
    const { user } = useAuth();
    const userId = Number(user?.id ?? user?.userId);
    const role = user?.role || "";
    const canProcess = ["ADMIN", "INVENTORY_MANAGER", "SALES_OFFICER"].includes(role);

    const [orders, setOrders] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [modal, setModal] = useState("");
    const [selected, setSelected] = useState(null);
    const [saving, setSaving] = useState(false);

    const emptyForm = () => ({
        customerId: "",
        warehouseId: "",
        notes: "",
        items: [{ productId: "", quantity: 1 }]
    });
    const [form, setForm] = useState(emptyForm);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [orderData, customerData, warehouseData, productData] =
                await Promise.all([
                    salesOrderApi.getAll({ status: statusFilter, search }),
                    customerApi.getAll(),
                    warehouseApi.getAll(),
                    productApi.getAll()
                ]);

            setOrders(Array.isArray(orderData) ? orderData : []);
            setCustomers(Array.isArray(customerData) ? customerData : []);
            setWarehouses(Array.isArray(warehouseData) ? warehouseData : []);
            setProducts(Array.isArray(productData) ? productData : []);
        } catch (err) {
            setError(err.message || "Unable to load sales orders.");
        } finally {
            setLoading(false);
        }
    }, [statusFilter, search]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadData();
    }, [loadData]);

    const activeCustomers = customers.filter(c => c.active !== false);
    const activeWarehouses = warehouses.filter(w => w.active !== false);
    const activeProducts = products.filter(p => p.active !== false);

    const productMap = useMemo(
        () => new Map(products.map(p => [String(p.id), p])),
        [products]
    );

    const formTotal = form.items.reduce((total, item) => {
        const product = productMap.get(String(item.productId));
        const price = Number(product?.unitPrice ?? product?.sellingPrice ?? 0);
        return total + price * Number(item.quantity || 0);
    }, 0);

    const openCreate = () => {
        setSelected(null);
        setForm(emptyForm());
        setModal("form");
    };

    const openEdit = (order) => {
        setSelected(order);
        setForm({
            customerId: String(order.customerId),
            warehouseId: String(order.warehouseId),
            notes: order.notes || "",
            items: (order.items || []).map(item => ({
                productId: String(item.productId),
                quantity: Number(item.quantity)
            }))
        });
        setModal("form");
    };

    const updateItem = (index, key, value) => {
        setForm(prev => ({
            ...prev,
            items: prev.items.map((item, i) =>
                i === index ? { ...item, [key]: value } : item
            )
        }));
    };

    const addItem = () =>
        setForm(prev => ({
            ...prev,
            items: [...prev.items, { productId: "", quantity: 1 }]
        }));

    const removeItem = (index) =>
        setForm(prev => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index)
        }));

    const submitForm = async (event) => {
        event.preventDefault();
        if (!userId) {
            setError("Unable to identify the current user. Please sign in again.");
            return;
        }

        const validItems = form.items.filter(
            item => item.productId && Number(item.quantity) > 0
        );

        if (!validItems.length) {
            setError("Add at least one product with a valid quantity.");
            return;
        }

        const ids = validItems.map(i => i.productId);
        if (new Set(ids).size !== ids.length) {
            setError("Duplicate products are not allowed. Please combine quantities.");
            return;
        }

        const payload = {
            customerId: Number(form.customerId),
            warehouseId: Number(form.warehouseId),
            createdBy: selected ? Number(selected.createdById) : userId,
            notes: form.notes.trim(),
            items: validItems.map(item => ({
                productId: Number(item.productId),
                quantity: Number(item.quantity)
            }))
        };

        setSaving(true);
        setError("");
        try {
            if (selected) {
                await salesOrderApi.update(selected.id, payload);
            } else {
                await salesOrderApi.create(payload);
            }
            setModal("");
            await loadData();
        } catch (err) {
            setError(err.message || "Failed to save sales order.");
        } finally {
            setSaving(false);
        }
    };

    const viewOrder = async (order) => {
        setSaving(true);
        try {
            const full = await salesOrderApi.getById(order.id);
            setSelected(full);
            setModal("details");
        } catch (err) {
            setError(err.message || "Unable to load order details.");
        } finally {
            setSaving(false);
        }
    };

    const confirmOrder = async (order) => {
        const message =
            `Confirm Sales Order #${order.id}?\n\n` +
            `This will deduct the ordered quantities from warehouse inventory.`;
        if (!window.confirm(message)) return;

        setSaving(true);
        setError("");
        try {
            await salesOrderApi.confirm(order.id, userId);
            await loadData();
        } catch (err) {
            setError(err.message || "Unable to confirm order.");
        } finally {
            setSaving(false);
        }
    };

    const cancelOrder = async (order) => {
        const confirmed = window.confirm(
            `Cancel Sales Order #${order.id}?\n\n` +
            (order.status === "CONFIRMED"
                ? "Inventory will be restored by the backend."
                : "This pending order will be cancelled.")
        );
        if (!confirmed) return;

        setSaving(true);
        setError("");
        try {
            await salesOrderApi.cancel(order.id, userId);
            await loadData();
        } catch (err) {
            setError(err.message || "Unable to cancel order.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="page-container so-page">
            <div className="page-header">
                <div>
                    <h1>Sales Orders</h1>
                    <p>Manage customer orders, confirmations and stock fulfillment.</p>
                </div>
                <button className="primary-button" onClick={openCreate}>
                    <Plus size={18} /> Create Sales Order
                </button>
            </div>

            <div className="so-summary">
                <div className="so-summary-card">
                    <span>Total Orders</span>
                    <strong>{orders.length}</strong>
                </div>
                <div className="so-summary-card">
                    <span>Pending</span>
                    <strong>{orders.filter(o => o.status === "PENDING").length}</strong>
                </div>
                <div className="so-summary-card">
                    <span>Confirmed</span>
                    <strong>{orders.filter(o => o.status === "CONFIRMED").length}</strong>
                </div>
                <div className="so-summary-card">
                    <span>Cancelled</span>
                    <strong>{orders.filter(o => o.status === "CANCELLED").length}</strong>
                </div>
            </div>

            <div className="so-toolbar">
                <div className="so-search">
                    <Search size={18} />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search orders or customers..."
                    />
                </div>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                    <option value="">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="CANCELLED">Cancelled</option>
                </select>
                <button className="secondary-button" onClick={loadData} title="Refresh">
                    <RefreshCw size={17} /> Refresh
                </button>
            </div>

            {error && (
                <div className="so-alert">
                    <AlertCircle size={18} /> {error}
                    <button onClick={() => setError("")}>Dismiss</button>
                </div>
            )}

            <div className="table-container">
                <table className="data-table so-table">
                    <thead>
                        <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Warehouse</th>
                            <th>Order Date</th>
                            <th>Items</th>
                            <th>Total Amount</th>
                            <th>Status</th>
                            <th>Created By</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="9" className="so-empty">Loading sales orders...</td></tr>
                        ) : orders.length === 0 ? (
                            <tr>
                                <td colSpan="9" className="so-empty">
                                    <ShoppingBag size={32} />
                                    <strong>No sales orders found</strong>
                                    <span>Create your first sales order to get started.</span>
                                </td>
                            </tr>
                        ) : orders.map(order => (
                            <tr key={order.id}>
                                <td><strong>SO-{String(order.id).padStart(4, "0")}</strong></td>
                                <td>{order.customerName || "—"}</td>
                                <td>{order.warehouseName || "—"}</td>
                                <td>{dateText(order.orderDate)}</td>
                                <td>{order.items?.length || 0}</td>

                                {/* Full amount appears when hovering over this cell */}
                                <td title={money(order.totalAmount)}>
                                    <strong>{money(order.totalAmount)}</strong>
                                </td>

                                <td><span className={statusClass(order.status)}>{order.status}</span></td>
                                <td>{order.createdByName || "—"}</td>
                                <td>
                                    <div className="so-actions">
                                        <button title="View details" onClick={() => viewOrder(order)}>
                                            <Eye size={16} />
                                        </button>
                                        {order.status === "PENDING" && (
                                            <button title="Edit" onClick={() => openEdit(order)}>
                                                <Pencil size={16} />
                                            </button>
                                        )}
                                        {order.status === "PENDING" && canProcess && (
                                            <button
                                                className="so-action-confirm"
                                                title="Confirm order (deducts stock)"
                                                onClick={() => confirmOrder(order)}
                                                disabled={saving}
                                            >
                                                <CheckCircle size={16} />
                                            </button>
                                        )}
                                        {["PENDING", "CONFIRMED"].includes(order.status) && canProcess && (
                                            <button
                                                className="so-action-cancel"
                                                title="Cancel order"
                                                onClick={() => cancelOrder(order)}
                                                disabled={saving}
                                            >
                                                <XCircle size={16} />
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {modal === "form" && (
                <div className="so-modal-backdrop" onClick={() => setModal("")}>
                    <div className="so-modal" onClick={e => e.stopPropagation()}>
                        <div className="so-modal-header">
                            <div>
                                <h2>{selected ? "Edit Sales Order" : "Create Sales Order"}</h2>
                                <p>{selected ? `Order #${selected.id}` : "Enter customer order details"}</p>
                            </div>
                            <button className="so-close" onClick={() => setModal("")}>×</button>
                        </div>

                        <form onSubmit={submitForm}>
                            <div className="so-form-grid">
                                <label>
                                    Customer *
                                    <select required value={form.customerId}
                                        onChange={e => setForm({...form, customerId:e.target.value})}>
                                        <option value="">Select customer</option>
                                        {activeCustomers.map(c => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Warehouse *
                                    <select required value={form.warehouseId}
                                        onChange={e => setForm({...form, warehouseId:e.target.value})}>
                                        <option value="">Select warehouse</option>
                                        {activeWarehouses.map(w => (
                                            <option key={w.id} value={w.id}>{w.name}</option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            <div className="so-items-heading">
                                <h3>Order Items</h3>
                                <button type="button" className="secondary-button" onClick={addItem}>
                                    <Plus size={16}/> Add Product
                                </button>
                            </div>

                            <div className="so-line-items">
                                {form.items.map((item, index) => {
                                    const product = productMap.get(String(item.productId));
                                    const price = Number(product?.unitPrice ?? product?.sellingPrice ?? 0);
                                    const subtotal = price * Number(item.quantity || 0);
                                    return (
                                        <div className="so-line-item" key={index}>
                                            <label className="so-product-field">
                                                Product *
                                                <select required value={item.productId}
                                                    onChange={e => updateItem(index, "productId", e.target.value)}>
                                                    <option value="">Select product</option>
                                                    {activeProducts.map(p => (
                                                        <option key={p.id} value={p.id}>
                                                            {p.sku} — {p.name} ({money(p.unitPrice ?? p.sellingPrice)})
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                            <label>
                                                Quantity *
                                                <input type="number" min="0.001" step="0.001" required
                                                    value={item.quantity}
                                                    onChange={e => updateItem(index, "quantity", e.target.value)} />
                                            </label>
                                            <div className="so-price-display">
                                                <span>Unit Price</span><strong>{money(price)}</strong>
                                                <span>Subtotal</span><strong>{money(subtotal)}</strong>
                                            </div>
                                            {form.items.length > 1 && (
                                                <button type="button" className="so-remove-item"
                                                    onClick={() => removeItem(index)} title="Remove item">
                                                    <Trash2 size={17}/>
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            <label className="so-notes-field">
                                Notes
                                <textarea rows="3" maxLength="5000" value={form.notes}
                                    onChange={e => setForm({...form, notes:e.target.value})}
                                    placeholder="Additional order notes..." />
                            </label>

                            <div className="so-total">
                                <span>Estimated Order Total</span>
                                <strong>{money(formTotal)}</strong>
                            </div>

                            <div className="so-modal-footer">
                                <button type="button" className="secondary-button" onClick={() => setModal("")}>
                                    Cancel
                                </button>
                                <button type="submit" className="primary-button" disabled={saving}>
                                    {saving ? "Saving..." : selected ? "Update Order" : "Create Order"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {modal === "details" && selected && (
                <div className="so-modal-backdrop" onClick={() => setModal("")}>
                    <div className="so-modal so-details-modal" onClick={e => e.stopPropagation()}>
                        <div className="so-modal-header">
                            <div>
                                <h2>Sales Order #{selected.id}</h2>
                                <p>Order details and line items</p>
                            </div>
                            <button className="so-close" onClick={() => setModal("")}>×</button>
                        </div>
                        <div className="so-details-grid">
                            <div><span>Customer</span><strong>{selected.customerName}</strong></div>
                            <div><span>Warehouse</span><strong>{selected.warehouseName}</strong></div>
                            <div><span>Created By</span><strong>{selected.createdByName}</strong></div>
                            <div><span>Order Date</span><strong>{dateText(selected.orderDate)}</strong></div>
                            <div><span>Status</span><strong><span className={statusClass(selected.status)}>{selected.status}</span></strong></div>
                            <div><span>Total</span><strong>{money(selected.totalAmount)}</strong></div>
                        </div>
                        <h3 className="so-details-items-title">Products</h3>
                        <div className="table-container">
                            <table className="data-table">
                                <thead><tr><th>SKU</th><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
                                <tbody>
                                    {(selected.items || []).map(item => (
                                        <tr key={item.id}>
                                            <td>{item.sku}</td>
                                            <td>{item.productName}</td>
                                            <td>{item.quantity}</td>
                                            <td>{money(item.unitPrice)}</td>
                                            <td>{money(item.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {selected.notes && <div className="so-details-notes"><strong>Notes:</strong> {selected.notes}</div>}
                        <div className="so-modal-footer">
                            <button className="secondary-button" onClick={() => setModal("")}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
