import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ClipboardCheck, RefreshCw, Package, Warehouse,
    CalendarDays, FileText, CheckCircle2, AlertCircle
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import {
    purchaseOrderApi,
    goodsReceiptApi,
    warehouseApi
} from "../services/api";
import "../styles/goods-receipts.css";

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(value || 0));
}

function formatDate(value) {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function GoodsReceipts() {
    const { user } = useAuth();

    const [orders, setOrders] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [receipts, setReceipts] = useState([]);
    const [selectedOrderId, setSelectedOrderId] = useState("");
    const [historyOrderId, setHistoryOrderId] = useState("");
    const [warehouseId, setWarehouseId] = useState("");
    const [quantities, setQuantities] = useState({});
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const eligibleOrders = useMemo(
        () => orders.filter((order) =>
            ["APPROVED", "PARTIALLY_RECEIVED"].includes(order.status)
        ),
        [orders]
    );

    const selectedOrder = useMemo(
        () => eligibleOrders.find(
            (order) => String(order.id) === String(selectedOrderId)
        ),
        [eligibleOrders, selectedOrderId]
    );

    const historyOrder = useMemo(
        () => orders.find(
            (order) => String(order.id) === String(historyOrderId)
        ),
        [orders, historyOrderId]
    );

    const remainingItems = useMemo(() => {
        if (!selectedOrder?.items) return [];

        return selectedOrder.items
            .map((item) => ({
                ...item,
                remaining: Math.max(
                    0,
                    Number(item.quantity) - Number(item.receivedQuantity || 0)
                ),
            }))
            .filter((item) => item.remaining > 0);
    }, [selectedOrder]);

    const loadInitialData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [orderData, warehouseData] = await Promise.all([
                purchaseOrderApi.getAll({}),
                warehouseApi.getAll(""),
            ]);

            const orderList = Array.isArray(orderData) ? orderData : [];
            const warehouseList = Array.isArray(warehouseData)
                ? warehouseData
                : [];

            setOrders(orderList);
            setWarehouses(warehouseList.filter((item) => item.active !== false));

            const availableOrders = orderList.filter((order) =>
                ["APPROVED", "PARTIALLY_RECEIVED"].includes(order.status)
            );

            setSelectedOrderId((current) => {
                if (
                    current &&
                    availableOrders.some((order) => String(order.id) === String(current))
                ) {
                    return current;
                }
                return availableOrders.length ? String(availableOrders[0].id) : "";
            });

            setHistoryOrderId((current) => {
                if (current && orderList.some(
                    (order) => String(order.id) === String(current)
                )) {
                    return current;
                }
                return orderList.length ? String(orderList[0].id) : "";
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadInitialData();
    }, [loadInitialData]);

    useEffect(() => {
        if (!selectedOrder) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setQuantities({});
            return;
        }

        const initialQuantities = {};
        selectedOrder.items?.forEach((item) => {
            const remaining = Math.max(
                0,
                Number(item.quantity) - Number(item.receivedQuantity || 0)
            );
            if (remaining > 0) {
                initialQuantities[item.id] = String(remaining);
            }
        });

        setQuantities(initialQuantities);
    }, [selectedOrder]);

    useEffect(() => {
        if (!historyOrder) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setReceipts([]);
            return;
        }

        let cancelled = false;
        setHistoryLoading(true);

        goodsReceiptApi.getAll(historyOrder.id)
            .then((data) => {
                if (!cancelled) {
                    setReceipts(Array.isArray(data) ? data : []);
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setHistoryLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [historyOrder]);

    const updateQuantity = (itemId, value) => {
        setQuantities((current) => ({
            ...current,
            [itemId]: value,
        }));
    };

    const handleReceive = async (event) => {
        event.preventDefault();
        setError("");
        setNotice("");

        if (!selectedOrder) {
            setError("Select an approved purchase order first.");
            return;
        }

        if (!warehouseId) {
            setError("Select the warehouse where these goods were received.");
            return;
        }

        if (!user?.id) {
            setError("Your signed-in user ID is unavailable. Please sign in again.");
            return;
        }

        const items = remainingItems
            .map((item) => ({
                purchaseOrderItemId: item.id,
                quantityReceived: Number(quantities[item.id] || 0),
            }))
            .filter((item) => item.quantityReceived > 0);

        if (!items.length) {
            setError("Enter a received quantity for at least one product.");
            return;
        }

        const invalidItem = remainingItems.find((item) => {
            const quantity = Number(quantities[item.id] || 0);
            return quantity < 0 || quantity > item.remaining;
        });

        if (invalidItem) {
            setError(
                `Received quantity for ${invalidItem.productName} cannot exceed ${invalidItem.remaining}.`
            );
            return;
        }

        setSaving(true);

        try {
            await goodsReceiptApi.create(selectedOrder.id, {
                warehouseId: Number(warehouseId),
                receivedBy: Number(user.id),
                notes: notes.trim(),
                items,
            });

            setNotice("Goods receipt recorded successfully. Inventory has been updated.");
            setNotes("");

            await loadInitialData();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const totalRemaining = remainingItems.reduce(
        (sum, item) => sum + item.remaining,
        0
    );

    return (
        <section className="gr-page">
            <div className="gr-heading">
                <div>
                    <div className="gr-eyebrow">PROCUREMENT / INVENTORY</div>
                    <h1>Goods Receipts</h1>
                    <p>Receive approved purchase orders into your warehouses and track delivery history.</p>
                </div>

                <button
                    className="gr-refresh"
                    onClick={loadInitialData}
                    disabled={loading}
                >
                    <RefreshCw size={17} className={loading ? "gr-spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="gr-summary-grid">
                <div className="gr-summary-card">
                    <div className="gr-summary-icon"><ClipboardCheck size={21} /></div>
                    <div>
                        <span>Receivable Orders</span>
                        <strong>{eligibleOrders.length}</strong>
                    </div>
                </div>

                <div className="gr-summary-card">
                    <div className="gr-summary-icon"><Package size={21} /></div>
                    <div>
                        <span>Pending Units</span>
                        <strong>{totalRemaining.toLocaleString("en-IN")}</strong>
                    </div>
                </div>

                <div className="gr-summary-card">
                    <div className="gr-summary-icon"><Warehouse size={21} /></div>
                    <div>
                        <span>Active Warehouses</span>
                        <strong>{warehouses.length}</strong>
                    </div>
                </div>
            </div>

            {notice && (
                <div className="gr-alert gr-success">
                    <CheckCircle2 size={18} />
                    <span>{notice}</span>
                    <button onClick={() => setNotice("")}>Dismiss</button>
                </div>
            )}

            {error && (
                <div className="gr-alert gr-error">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                    <button onClick={() => setError("")}>Dismiss</button>
                </div>
            )}

            <div className="gr-main-grid">
                <div className="gr-panel">
                    <div className="gr-panel-heading">
                        <div>
                            <span className="gr-section-label">INBOUND OPERATIONS</span>
                            <h2>Record Goods Receipt</h2>
                        </div>
                        <ClipboardCheck size={22} />
                    </div>

                    {loading ? (
                        <div className="gr-empty">Loading purchase orders and warehouses...</div>
                    ) : eligibleOrders.length === 0 ? (
                        <div className="gr-empty">
                            <Package size={30} />
                            <strong>No receivable purchase orders</strong>
                            <span>Orders must be approved before goods can be received.</span>
                        </div>
                    ) : (
                        <form onSubmit={handleReceive}>
                            <div className="gr-form-grid">
                                <label className="gr-field">
                                    <span>Purchase Order <b>*</b></span>
                                    <select
                                        value={selectedOrderId}
                                        onChange={(event) => setSelectedOrderId(event.target.value)}
                                        required
                                    >
                                        {eligibleOrders.map((order) => (
                                            <option key={order.id} value={order.id}>
                                                PO-{String(order.id).padStart(4, "0")} · {order.supplierName} · {order.status.replaceAll("_", " ")}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="gr-field">
                                    <span>Receiving Warehouse <b>*</b></span>
                                    <select
                                        value={warehouseId}
                                        onChange={(event) => setWarehouseId(event.target.value)}
                                        required
                                    >
                                        <option value="">Select warehouse</option>
                                        {warehouses.map((warehouse) => (
                                            <option key={warehouse.id} value={warehouse.id}>
                                                {warehouse.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            {selectedOrder && (
                                <div className="gr-order-meta">
                                    <div>
                                        <span>Supplier</span>
                                        <strong>{selectedOrder.supplierName}</strong>
                                    </div>
                                    <div>
                                        <span>Order Date</span>
                                        <strong>{formatDate(selectedOrder.orderDate)}</strong>
                                    </div>
                                    <div>
                                        <span>Expected Date</span>
                                        <strong>{formatDate(selectedOrder.expectedDate)}</strong>
                                    </div>
                                    <div>
                                        <span>Order Status</span>
                                        <strong className="gr-status">
                                            {selectedOrder.status.replaceAll("_", " ")}
                                        </strong>
                                    </div>
                                </div>
                            )}

                            <div className="gr-items-heading">
                                <div>
                                    <h3>Products to Receive</h3>
                                    <span>Enter the quantity physically received for each item.</span>
                                </div>
                                <span className="gr-item-count">{remainingItems.length} remaining</span>
                            </div>

                            {remainingItems.length === 0 ? (
                                <div className="gr-empty gr-empty-small">
                                    All products on this order have already been received.
                                </div>
                            ) : (
                                <div className="gr-table-wrap">
                                    <table className="gr-table">
                                        <thead>
                                            <tr>
                                                <th>Product</th>
                                                <th>Ordered</th>
                                                <th>Received</th>
                                                <th>Remaining</th>
                                                <th>Receive Now</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {remainingItems.map((item) => (
                                                <tr key={item.id}>
                                                    <td>
                                                        <strong>{item.productName}</strong>
                                                        <span>{item.sku}</span>
                                                    </td>
                                                    <td>{item.quantity}</td>
                                                    <td>{item.receivedQuantity || 0}</td>
                                                    <td><strong>{item.remaining}</strong></td>
                                                    <td>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={item.remaining}
                                                            step="0.001"
                                                            value={quantities[item.id] ?? ""}
                                                            onChange={(event) =>
                                                                updateQuantity(item.id, event.target.value)
                                                            }
                                                            aria-label={`Quantity received for ${item.productName}`}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            <label className="gr-field gr-notes-field">
                                <span>Receipt Notes</span>
                                <textarea
                                    rows="3"
                                    maxLength="5000"
                                    value={notes}
                                    onChange={(event) => setNotes(event.target.value)}
                                    placeholder="Optional delivery condition, invoice reference or remarks..."
                                />
                            </label>

                            <div className="gr-form-footer">
                                <span>Received by: <strong>{user?.name || "Signed-in user"}</strong></span>
                                <button
                                    type="submit"
                                    className="gr-submit"
                                    disabled={saving || !remainingItems.length || !warehouses.length}
                                >
                                    {saving ? "Recording..." : "Record Goods Receipt"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                <aside className="gr-side-panel">
                    <div className="gr-panel-heading">
                        <div>
                            <span className="gr-section-label">ORDER DETAILS</span>
                            <h2>Purchase Order</h2>
                        </div>
                        <FileText size={21} />
                    </div>

                    {selectedOrder ? (
                        <>
                            <div className="gr-order-number">
                                PO-{String(selectedOrder.id).padStart(4, "0")}
                            </div>
                            <div className="gr-detail-row">
                                <span>Supplier</span>
                                <strong>{selectedOrder.supplierName}</strong>
                            </div>
                            <div className="gr-detail-row">
                                <span>Created By</span>
                                <strong>{selectedOrder.createdByName}</strong>
                            </div>
                            <div className="gr-detail-row">
                                <span>Total Amount</span>
                                <strong>{formatCurrency(selectedOrder.totalAmount)}</strong>
                            </div>
                            <div className="gr-detail-row">
                                <span>Line Items</span>
                                <strong>{selectedOrder.items?.length || 0}</strong>
                            </div>
                            <div className="gr-detail-row">
                                <span>Expected Delivery</span>
                                <strong>{formatDate(selectedOrder.expectedDate)}</strong>
                            </div>
                            {selectedOrder.notes && (
                                <div className="gr-order-notes">
                                    <span>Order Notes</span>
                                    <p>{selectedOrder.notes}</p>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="gr-empty">Select a receivable order to view its details.</div>
                    )}
                </aside>
            </div>

            <div className="gr-panel gr-history-panel">
                <div className="gr-panel-heading">
                    <div>
                        <span className="gr-section-label">AUDIT TRAIL</span>
                        <h2>Receipt History</h2>
                        <p>Previously recorded receipts for the selected purchase order.</p>
                    </div>
                    <CalendarDays size={22} />
                </div>

                <label className="gr-field gr-history-order-select">
                    <span>Purchase Order</span>
                    <select
                        value={historyOrderId}
                        onChange={(event) => setHistoryOrderId(event.target.value)}
                    >
                        <option value="">Select purchase order</option>
                        {orders.map((order) => (
                            <option key={order.id} value={order.id}>
                                PO-{String(order.id).padStart(4, "0")} · {order.supplierName} · {order.status.replaceAll("_", " ")}
                            </option>
                        ))}
                    </select>
                </label>

                {!historyOrder ? (
                    <div className="gr-empty">Select a purchase order to view its receipt history.</div>
                ) : historyLoading ? (
                    <div className="gr-empty">Loading receipt history...</div>
                ) : receipts.length === 0 ? (
                    <div className="gr-empty">
                        <ClipboardCheck size={28} />
                        <strong>No receipts recorded yet</strong>
                        <span>Receipts will appear here after goods are recorded.</span>
                    </div>
                ) : (
                    <div className="gr-history-list">
                        {receipts.map((receipt) => (
                            <div className="gr-receipt-card" key={receipt.id}>
                                <div className="gr-receipt-top">
                                    <div>
                                        <strong>GR-{String(receipt.id).padStart(4, "0")}</strong>
                                        <span>{formatDate(receipt.receiptDate)}</span>
                                    </div>
                                    <span className="gr-receipt-badge">Recorded</span>
                                </div>
                                <div className="gr-receipt-meta">
                                    <span><Warehouse size={14} /> {receipt.warehouseName}</span>
                                    <span>Received by: {receipt.receivedByName}</span>
                                </div>
                                <div className="gr-receipt-items">
                                    {receipt.items?.map((item) => (
                                        <span key={item.id}>
                                            {item.productName}: <strong>{item.quantityReceived}</strong>
                                        </span>
                                    ))}
                                </div>
                                {receipt.notes && <p className="gr-receipt-notes">{receipt.notes}</p>}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default GoodsReceipts;
