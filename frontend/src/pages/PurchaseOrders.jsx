import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Plus, RefreshCw, Search, X, Pencil, CheckCircle,
    Ban, PackageCheck, History, ClipboardList, Trash2
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import {
    purchaseOrderApi, goodsReceiptApi, supplierApi,
    productApi, warehouseApi
} from "../services/api";
import "../styles/modules.css";

const today = () => new Date().toISOString().slice(0, 10);

const emptyOrder = () => ({
    supplierId: "",
    orderDate: today(),
    expectedDate: "",
    notes: "",
    items: [{ productId: "", quantity: "1", unitCost: "0" }],
});

const currency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(value || 0));

const number = (value) => Number(value || 0);

const statusClass = (status) => {
    const value = (status || "").toLowerCase().replaceAll("_", "-");
    return `status-pill po-status-${value}`;
};

function PurchaseOrders() {
    const { user } = useAuth();
    const userId = user?.id ?? user?.userId;
    const role = user?.role || "";
    const canApprove = ["ADMIN", "INVENTORY_MANAGER"].includes(role);
    const canReceive = canApprove;

    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [warehouses, setWarehouses] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [orderModal, setOrderModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [orderForm, setOrderForm] = useState(emptyOrder());

    const [receiptOrder, setReceiptOrder] = useState(null);
    const [receiptForm, setReceiptForm] = useState({
        warehouseId: "",
        notes: "",
        quantities: {},
    });

    const [historyOrder, setHistoryOrder] = useState(null);
    const [receipts, setReceipts] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const loadOrders = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const data = await purchaseOrderApi.getAll({
                status: statusFilter,
                search: search.trim(),
            });
            setOrders(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [statusFilter, search]);

    const loadReferenceData = useCallback(async () => {
        try {
            const [supplierData, productData, warehouseData] = await Promise.all([
                supplierApi.getAll(),
                productApi.getAll(),
                warehouseApi.getAll(),
            ]);

            setSuppliers((Array.isArray(supplierData) ? supplierData : [])
                .filter((item) => item.active !== false));
            setProducts((Array.isArray(productData) ? productData : [])
                .filter((item) => item.active !== false));
            setWarehouses((Array.isArray(warehouseData) ? warehouseData : [])
                .filter((item) => item.active !== false));
        } catch (err) {
            setError(err.message);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadReferenceData();
    }, [loadReferenceData]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadOrders();
    }, [loadOrders]);

    const totals = useMemo(() => ({
        all: orders.length,
        pending: orders.filter((o) => o.status === "PENDING").length,
        approved: orders.filter((o) =>
            ["APPROVED", "PARTIALLY_RECEIVED"].includes(o.status)
        ).length,
        received: orders.filter((o) => o.status === "RECEIVED").length,
    }), [orders]);

    const openCreate = () => {
        setEditingId(null);
        setOrderForm(emptyOrder());
        setError("");
        setNotice("");
        setOrderModal(true);
    };

    const openEdit = (order) => {
        setEditingId(order.id);
        setOrderForm({
            supplierId: String(order.supplierId),
            orderDate: order.orderDate || today(),
            expectedDate: order.expectedDate || "",
            notes: order.notes || "",
            items: (order.items || []).map((item) => ({
                productId: String(item.productId),
                quantity: String(item.quantity),
                unitCost: String(item.unitCost),
            })),
        });
        setError("");
        setOrderModal(true);
    };

    const updateOrderField = (name, value) => {
        setOrderForm((current) => ({ ...current, [name]: value }));
    };

    const updateItem = (index, name, value) => {
        setOrderForm((current) => ({
            ...current,
            items: current.items.map((item, i) =>
                i === index ? { ...item, [name]: value } : item
            ),
        }));
    };

    const addItem = () => {
        setOrderForm((current) => ({
            ...current,
            items: [...current.items, {
                productId: "",
                quantity: "1",
                unitCost: "0",
            }],
        }));
    };

    const removeItem = (index) => {
        setOrderForm((current) => ({
            ...current,
            items: current.items.filter((_, i) => i !== index),
        }));
    };

    const orderTotal = orderForm.items.reduce(
        (sum, item) => sum + number(item.quantity) * number(item.unitCost),
        0
    );

    const saveOrder = async (event) => {
        event.preventDefault();
        setError("");

        if (!userId) {
            setError("Your login session does not contain a user ID. Sign out and sign in again.");
            return;
        }

        if (!orderForm.supplierId) {
            setError("Please select a supplier.");
            return;
        }

        if (!orderForm.items.length ||
            orderForm.items.some((item) =>
                !item.productId || number(item.quantity) <= 0 ||
                number(item.unitCost) < 0
            )) {
            setError("Add valid products, quantities and unit costs to every line.");
            return;
        }

        const productIds = orderForm.items.map((item) => item.productId);
        if (new Set(productIds).size !== productIds.length) {
            setError("Duplicate products are not allowed in one purchase order.");
            return;
        }

        const payload = {
            supplierId: Number(orderForm.supplierId),
            createdBy: Number(userId),
            orderDate: orderForm.orderDate,
            expectedDate: orderForm.expectedDate || null,
            notes: orderForm.notes.trim(),
            items: orderForm.items.map((item) => ({
                productId: Number(item.productId),
                quantity: Number(item.quantity),
                unitCost: Number(item.unitCost),
            })),
        };

        setSaving(true);
        try {
            if (editingId) {
                await purchaseOrderApi.update(editingId, payload);
                setNotice("Purchase order updated successfully.");
            } else {
                await purchaseOrderApi.create(payload);
                setNotice("Purchase order created successfully.");
            }

            setOrderModal(false);
            setEditingId(null);
            await loadOrders();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const approveOrder = async (order) => {
        if (!userId) {
            setError("Your login session does not contain a user ID. Please sign in again.");
            return;
        }

        if (!window.confirm(`Approve purchase order #${order.id}?`)) return;

        setError("");
        setNotice("");
        try {
            await purchaseOrderApi.approve(order.id, userId);
            setNotice(`Purchase order #${order.id} approved.`);
            await loadOrders();
        } catch (err) {
            setError(err.message);
        }
    };

    const cancelOrder = async (order) => {
        if (!window.confirm(
            `Cancel purchase order #${order.id}? This action cannot be undone.`
        )) return;

        setError("");
        setNotice("");
        try {
            await purchaseOrderApi.cancel(order.id);
            setNotice(`Purchase order #${order.id} cancelled.`);
            await loadOrders();
        } catch (err) {
            setError(err.message);
        }
    };

    const openReceipt = (order) => {
        const quantities = {};
        (order.items || []).forEach((item) => {
            const remaining = number(item.quantity) - number(item.receivedQuantity);
            quantities[item.id] = remaining > 0 ? String(remaining) : "";
        });

        setReceiptOrder(order);
        setReceiptForm({
            warehouseId: "",
            notes: "",
            quantities,
        });
        setError("");
    };

    const submitReceipt = async (event) => {
        event.preventDefault();
        setError("");

        if (!userId) {
            setError("Your login session does not contain a user ID. Please sign in again.");
            return;
        }

        const items = (receiptOrder.items || [])
            .filter((item) => number(receiptForm.quantities[item.id]) > 0)
            .map((item) => ({
                purchaseOrderItemId: item.id,
                quantityReceived: number(receiptForm.quantities[item.id]),
            }));

        if (!receiptForm.warehouseId) {
            setError("Select the warehouse where these goods were received.");
            return;
        }

        if (!items.length) {
            setError("Enter a received quantity for at least one product.");
            return;
        }

        setSaving(true);
        try {
            await goodsReceiptApi.create(receiptOrder.id, {
                warehouseId: Number(receiptForm.warehouseId),
                receivedBy: Number(userId),
                notes: receiptForm.notes.trim(),
                items,
            });

            setReceiptOrder(null);
            setNotice(`Goods receipt recorded for purchase order #${receiptOrder.id}. Inventory has been updated.`);
            await loadOrders();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const openHistory = async (order) => {
        setHistoryOrder(order);
        setReceipts([]);
        setHistoryLoading(true);
        setError("");

        try {
            const data = await goodsReceiptApi.getAll(order.id);
            setReceipts(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setHistoryLoading(false);
        }
    };

    return (
        <section className="module-page">
            <div className="module-heading">
                <div>
                    <div className="module-eyebrow">PROCUREMENT</div>
                    <h1>Purchase Orders</h1>
                    <p>Create supplier orders, manage approvals and receive incoming stock.</p>
                </div>
                <button className="primary-button" onClick={openCreate}>
                    <Plus size={18} /> Create Purchase Order
                </button>
            </div>

            <div className="po-summary-grid">
                <div className="po-summary-card">
                    <span>Total Orders</span>
                    <strong>{totals.all}</strong>
                </div>
                <div className="po-summary-card">
                    <span>Pending Approval</span>
                    <strong>{totals.pending}</strong>
                </div>
                <div className="po-summary-card">
                    <span>Awaiting Goods</span>
                    <strong>{totals.approved}</strong>
                </div>
                <div className="po-summary-card">
                    <span>Fully Received</span>
                    <strong>{totals.received}</strong>
                </div>
            </div>

            {notice && (
                <div className="module-notice">
                    {notice}
                    <button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button>
                </div>
            )}
            {error && (
                <div className="module-error">
                    <span>{error}</span>
                    <button onClick={() => setError("")} aria-label="Dismiss"><X size={16} /></button>
                </div>
            )}

            <div className="module-toolbar po-toolbar">
                <div className="module-search">
                    <Search size={18} />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        onKeyDown={(event) => event.key === "Enter" && loadOrders()}
                        placeholder="Search order or supplier..."
                    />
                    {search && (
                        <button onClick={() => setSearch("")} aria-label="Clear search">
                            <X size={16} />
                        </button>
                    )}
                </div>

                <select
                    className="po-filter"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                >
                    <option value="">All statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Approved</option>
                    <option value="PARTIALLY_RECEIVED">Partially Received</option>
                    <option value="RECEIVED">Received</option>
                    <option value="CANCELLED">Cancelled</option>
                </select>

                <button className="secondary-button" onClick={loadOrders} disabled={loading}>
                    <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
                </button>
            </div>

            <div className="module-table-card">
                <div className="module-table-scroll">
                    <table className="module-table po-table">
                        <thead>
                            <tr>
                                <th>Order</th>
                                <th>Supplier</th>
                                <th>Order Date</th>
                                <th>Expected</th>
                                <th>Items</th>
                                <th>Total Amount</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="8" className="table-message">Loading purchase orders...</td></tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="table-message">
                                        <ClipboardList size={28} />
                                        <strong>No purchase orders found</strong>
                                        <span>Create a purchase order or adjust your filters.</span>
                                    </td>
                                </tr>
                            ) : orders.map((order) => (
                                <tr key={order.id}>
                                    <td><strong>PO-{String(order.id).padStart(4, "0")}</strong></td>
                                    <td>{order.supplierName}</td>
                                    <td>{order.orderDate || "—"}</td>
                                    <td>{order.expectedDate || "—"}</td>
                                    <td>{order.items?.length || 0}</td>
                                    <td>{currency(order.totalAmount)}</td>
                                    <td><span className={statusClass(order.status)}>{order.status?.replaceAll("_", " ")}</span></td>
                                    <td>
                                        <div className="table-actions po-actions">
                                            {order.status === "PENDING" && (
                                                <button className="icon-button edit-action" title="Edit order" onClick={() => openEdit(order)}>
                                                    <Pencil size={16} />
                                                </button>
                                            )}
                                            {canApprove && order.status === "PENDING" && (
                                                <button className="icon-button po-approve" title="Approve order" onClick={() => approveOrder(order)}>
                                                    <CheckCircle size={16} />
                                                </button>
                                            )}
                                            {canReceive && ["APPROVED", "PARTIALLY_RECEIVED"].includes(order.status) && (
                                                <button className="icon-button po-receive" title="Record goods receipt" onClick={() => openReceipt(order)}>
                                                    <PackageCheck size={16} />
                                                </button>
                                            )}
                                            <button className="icon-button" title="Receipt history" onClick={() => openHistory(order)}>
                                                <History size={16} />
                                            </button>
                                            {["PENDING", "APPROVED"].includes(order.status) && (
                                                <button className="icon-button delete-action" title="Cancel order" onClick={() => cancelOrder(order)}>
                                                    <Ban size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="table-footer">Showing {orders.length} purchase orders</div>
            </div>

            {orderModal && (
                <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && setOrderModal(false)}>
                    <div className="module-modal po-modal">
                        <div className="modal-heading">
                            <div>
                                <span>PROCUREMENT / {editingId ? "EDIT ORDER" : "NEW ORDER"}</span>
                                <h2>{editingId ? `Edit PO-${editingId}` : "Create Purchase Order"}</h2>
                            </div>
                            <button className="icon-button" onClick={() => setOrderModal(false)} disabled={saving}><X size={20} /></button>
                        </div>

                        <form onSubmit={saveOrder}>
                            <div className="module-form-grid">
                                <label className="module-field">
                                    <span>Supplier *</span>
                                    <select required value={orderForm.supplierId} onChange={(e) => updateOrderField("supplierId", e.target.value)}>
                                        <option value="">Select supplier</option>
                                        {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                                    </select>
                                </label>
                                <label className="module-field">
                                    <span>Order Date *</span>
                                    <input type="date" required value={orderForm.orderDate} onChange={(e) => updateOrderField("orderDate", e.target.value)} />
                                </label>
                                <label className="module-field">
                                    <span>Expected Delivery Date</span>
                                    <input type="date" min={orderForm.orderDate} value={orderForm.expectedDate} onChange={(e) => updateOrderField("expectedDate", e.target.value)} />
                                </label>
                                <label className="module-field field-full">
                                    <span>Notes</span>
                                    <textarea rows="2" maxLength="5000" value={orderForm.notes} onChange={(e) => updateOrderField("notes", e.target.value)} />
                                </label>
                            </div>

                            <div className="po-lines-heading">
                                <div><h3>Order Items</h3><span>Add products and their purchase quantities.</span></div>
                                <button type="button" className="secondary-button" onClick={addItem}><Plus size={16} /> Add Item</button>
                            </div>

                            <div className="po-line-list">
                                {orderForm.items.map((item, index) => (
                                    <div className="po-line" key={index}>
                                        <label className="module-field po-product-field">
                                            <span>Product *</span>
                                            <select required value={item.productId} onChange={(e) => {
                                                const selected = products.find((p) => String(p.id) === e.target.value);
                                                updateItem(index, "productId", e.target.value);
                                                if (selected?.costPrice != null) updateItem(index, "unitCost", String(selected.costPrice));
                                            }}>
                                                <option value="">Select product</option>
                                                {products.map((product) => <option key={product.id} value={product.id}>{product.sku} — {product.name}</option>)}
                                            </select>
                                        </label>
                                        <label className="module-field">
                                            <span>Quantity *</span>
                                            <input type="number" required min="0.001" step="0.001" value={item.quantity} onChange={(e) => updateItem(index, "quantity", e.target.value)} />
                                        </label>
                                        <label className="module-field">
                                            <span>Unit Cost (₹) *</span>
                                            <input type="number" required min="0" step="0.01" value={item.unitCost} onChange={(e) => updateItem(index, "unitCost", e.target.value)} />
                                        </label>
                                        <button type="button" className="icon-button delete-action po-remove-line" title="Remove item" disabled={orderForm.items.length === 1} onClick={() => removeItem(index)}>
                                            <Trash2 size={17} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="po-total"><span>Order Total</span><strong>{currency(orderTotal)}</strong></div>
                            {error && <div className="module-error modal-error">{error}</div>}
                            <div className="modal-actions">
                                <button type="button" className="secondary-button" disabled={saving} onClick={() => setOrderModal(false)}>Cancel</button>
                                <button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving..." : editingId ? "Save Changes" : "Create Purchase Order"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {receiptOrder && (
                <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && setReceiptOrder(null)}>
                    <div className="module-modal po-modal">
                        <div className="modal-heading">
                            <div>
                                <span>INVENTORY / GOODS RECEIVING</span>
                                <h2>Receive PO-{receiptOrder.id}</h2>
                            </div>
                            <button className="icon-button" onClick={() => setReceiptOrder(null)} disabled={saving}><X size={20} /></button>
                        </div>

                        <div className="po-warning">
                            <PackageCheck size={18} />
                            Recording a receipt immediately increases inventory in the selected warehouse.
                        </div>

                        <form onSubmit={submitReceipt}>
                            <div className="module-form-grid">
                                <label className="module-field field-full">
                                    <span>Receiving Warehouse *</span>
                                    <select required value={receiptForm.warehouseId} onChange={(e) => setReceiptForm((f) => ({ ...f, warehouseId: e.target.value }))}>
                                        <option value="">Select warehouse</option>
                                        {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name} — {warehouse.location || "No location"}</option>)}
                                    </select>
                                </label>
                                <label className="module-field field-full">
                                    <span>Receipt Notes</span>
                                    <textarea rows="2" maxLength="5000" value={receiptForm.notes} onChange={(e) => setReceiptForm((f) => ({ ...f, notes: e.target.value }))} />
                                </label>
                            </div>

                            <div className="po-lines-heading">
                                <div><h3>Quantities Received</h3><span>Enter only the quantities physically received now.</span></div>
                            </div>

                            <div className="po-receive-list">
                                {(receiptOrder.items || []).map((item) => {
                                    const remaining = number(item.quantity) - number(item.receivedQuantity);
                                    return (
                                        <div className="po-receive-line" key={item.id}>
                                            <div>
                                                <strong>{item.productName}</strong>
                                                <span>{item.sku} · Ordered {item.quantity} · Received {item.receivedQuantity} · Remaining {remaining}</span>
                                            </div>
                                            <label className="module-field">
                                                <span>Receive now</span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={remaining}
                                                    step="0.001"
                                                    disabled={remaining <= 0}
                                                    value={receiptForm.quantities[item.id] ?? ""}
                                                    onChange={(e) => setReceiptForm((f) => ({
                                                        ...f,
                                                        quantities: { ...f.quantities, [item.id]: e.target.value },
                                                    }))}
                                                />
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>

                            {error && <div className="module-error modal-error">{error}</div>}
                            <div className="modal-actions">
                                <button type="button" className="secondary-button" disabled={saving} onClick={() => setReceiptOrder(null)}>Cancel</button>
                                <button type="submit" className="primary-button" disabled={saving}>{saving ? "Recording..." : "Record Goods Receipt"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {historyOrder && (
                <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setHistoryOrder(null)}>
                    <div className="module-modal po-modal">
                        <div className="modal-heading">
                            <div>
                                <span>PROCUREMENT / RECEIPT HISTORY</span>
                                <h2>PO-{historyOrder.id} Receipts</h2>
                            </div>
                            <button className="icon-button" onClick={() => setHistoryOrder(null)}><X size={20} /></button>
                        </div>

                        {historyLoading ? (
                            <p className="po-history-empty">Loading receipt history...</p>
                        ) : receipts.length === 0 ? (
                            <div className="po-history-empty"><History size={28} /><strong>No receipts recorded</strong><span>Goods receipts for this purchase order will appear here.</span></div>
                        ) : (
                            <div className="po-history-list">
                                {receipts.map((receipt) => (
                                    <article className="po-history-card" key={receipt.id}>
                                        <div className="po-history-top">
                                            <strong>GR-{String(receipt.id).padStart(4, "0")}</strong>
                                            <span>{receipt.receiptDate ? new Date(receipt.receiptDate).toLocaleString("en-IN") : "—"}</span>
                                        </div>
                                        <p><b>Warehouse:</b> {receipt.warehouseName}</p>
                                        <p><b>Received by:</b> {receipt.receivedByName}</p>
                                        <div className="po-history-items">
                                            {(receipt.items || []).map((item) => (
                                                <div key={item.id}>
                                                    <span>{item.sku} — {item.productName}</span>
                                                    <strong>{item.quantityReceived}</strong>
                                                </div>
                                            ))}
                                        </div>
                                        {receipt.notes && <p><b>Notes:</b> {receipt.notes}</p>}
                                    </article>
                                ))}
                            </div>
                        )}

                        <div className="modal-actions">
                            <button className="secondary-button" onClick={() => setHistoryOrder(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}

export default PurchaseOrders;
