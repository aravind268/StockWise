import { useCallback, useEffect, useState } from "react";
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    ArrowLeftRight,
    Search,
    RefreshCw,
    X,
    History,
    Package,
    Warehouse,
    AlertCircle
} from "lucide-react";
import {
    stockMovementApi,
    productApi,
    warehouseApi
} from "../services/api";
import { useAuth } from "../context/useAuth";
import "../styles/modules.css";

const emptyForm = {
    productId: "",
    warehouseId: "",
    sourceWarehouseId: "",
    destinationWarehouseId: "",
    quantity: "",
    referenceType: "",
    referenceId: "",
    notes: ""
};

const movementTabs = [
    { id: "IN", label: "Stock IN", icon: ArrowDownToLine },
    { id: "OUT", label: "Stock OUT", icon: ArrowUpFromLine },
    { id: "TRANSFER", label: "Transfer", icon: ArrowLeftRight }
];

function StockMovements() {
    const { user } = useAuth();

    const [movements, setMovements] = useState([]);
    const [products, setProducts] = useState([]);
    const [warehouses, setWarehouses] = useState([]);

    const [activeTab, setActiveTab] = useState("IN");

    const [productFilter, setProductFilter] = useState("");
    const [warehouseFilter, setWarehouseFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");

    const [form, setForm] = useState({ ...emptyForm });

    const [loading, setLoading] = useState(true);
    const [loadingDropdowns, setLoadingDropdowns] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadMovements = useCallback(async (filters = {}) => {
        setLoading(true);
        setError("");

        try {
            const data = await stockMovementApi.getAll(filters);
            const list = Array.isArray(data) ? data : [];

            setMovements(list);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const loadDropdownData = useCallback(async () => {
        setLoadingDropdowns(true);

        try {
            const [productData, warehouseData] = await Promise.all([
                productApi.getAll(),
                warehouseApi.getAll()
            ]);

            setProducts(
                Array.isArray(productData)
                    ? productData.filter(product => product.active)
                    : []
            );

            setWarehouses(
                Array.isArray(warehouseData)
                    ? warehouseData.filter(warehouse => warehouse.active)
                    : []
            );
        } catch (err) {
            setError(err.message);
        } finally {
            setLoadingDropdowns(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadMovements();
        loadDropdownData();
    }, [loadMovements, loadDropdownData]);

    const updateField = (name, value) => {
        setForm(current => ({ ...current, [name]: value }));
    };

    const changeTab = (tab) => {
        setActiveTab(tab);
        setForm({ ...emptyForm });
        setError("");
        setNotice("");
    };

    const handleFilter = (event) => {
        event.preventDefault();

        loadMovements({
            productId: productFilter,
            warehouseId: warehouseFilter,
            movementType: typeFilter
        });
    };

    const clearFilters = () => {
        setProductFilter("");
        setWarehouseFilter("");
        setTypeFilter("");
        loadMovements();
    };

    const refreshAll = async () => {
        await Promise.all([
            loadMovements({
                productId: productFilter,
                warehouseId: warehouseFilter,
                movementType: typeFilter
            }),
            loadDropdownData()
        ]);
    };

    const validateForm = () => {
        if (!form.productId) {
            return "Please select a product.";
        }

        const quantity = Number(form.quantity);

        if (!Number.isFinite(quantity) || quantity < 0.001) {
            return "Quantity must be at least 0.001.";
        }

        if (activeTab === "TRANSFER") {
            if (!form.sourceWarehouseId || !form.destinationWarehouseId) {
                return "Please select both source and destination warehouses.";
            }

            if (form.sourceWarehouseId === form.destinationWarehouseId) {
                return "Source and destination warehouses must be different.";
            }
        } else if (!form.warehouseId) {
            return "Please select a warehouse.";
        }

        if (
            form.referenceId &&
            (!Number.isInteger(Number(form.referenceId)) ||
                Number(form.referenceId) <= 0)
        ) {
            return "Reference ID must be a positive whole number.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setNotice("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        if (!user?.id) {
            setError("Your user session is invalid. Please log in again.");
            return;
        }

        const commonPayload = {
            productId: Number(form.productId),
            quantity: Number(form.quantity),
            notes: form.notes.trim() || null,
            createdBy: Number(user.id)
        };

        let payload;

        if (activeTab === "TRANSFER") {
            payload = {
                ...commonPayload,
                sourceWarehouseId: Number(form.sourceWarehouseId),
                destinationWarehouseId: Number(form.destinationWarehouseId)
            };
        } else {
            payload = {
                ...commonPayload,
                warehouseId: Number(form.warehouseId),
                referenceType: form.referenceType.trim() || null,
                referenceId: form.referenceId
                    ? Number(form.referenceId)
                    : null
            };
        }

        setSaving(true);

        try {
            if (activeTab === "IN") {
                await stockMovementApi.stockIn(payload);
                setNotice("Stock IN movement recorded successfully.");
            } else if (activeTab === "OUT") {
                await stockMovementApi.stockOut(payload);
                setNotice("Stock OUT movement recorded successfully.");
            } else {
                await stockMovementApi.transfer(payload);
                setNotice("Warehouse transfer completed successfully.");
            }

            setForm({ ...emptyForm });

            await loadMovements({
                productId: productFilter,
                warehouseId: warehouseFilter,
                movementType: typeFilter
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "—";

        const parsed = new Date(date);

        return Number.isNaN(parsed.getTime())
            ? "—"
            : parsed.toLocaleString("en-IN");
    };

    const getMovementLabel = (movement) => {
        if (movement.referenceType === "TRANSFER") {
            return movement.movementType === "IN"
                ? "Transfer IN"
                : "Transfer OUT";
        }

        return movement.movementType === "IN"
            ? "Stock IN"
            : "Stock OUT";
    };

    const getMovementClass = (movement) => {
        if (movement.referenceType === "TRANSFER") {
            return "movement-transfer";
        }

        return movement.movementType === "IN"
            ? "movement-in"
            : "movement-out";
    };

    const getReference = (movement) => {
        if (movement.referenceType === "TRANSFER") {
            return `Transfer #${movement.referenceId ?? movement.id}`;
        }

        if (movement.referenceType && movement.referenceId) {
            return `${movement.referenceType} #${movement.referenceId}`;
        }

        return movement.referenceType || "Manual";
    };

    const selectedProduct = products.find(
        product => String(product.id) === form.productId
    );

    const selectedSourceWarehouse = warehouses.find(
        warehouse => String(warehouse.id) === form.sourceWarehouseId
    );

    const selectedDestinationWarehouse = warehouses.find(
        warehouse => String(warehouse.id) === form.destinationWarehouseId
    );

    const selectedWarehouse = warehouses.find(
        warehouse => String(warehouse.id) === form.warehouseId
    );

    return (
        <section className="module-page">
            <div className="module-heading">
                <div>
                    <div className="module-eyebrow">INVENTORY OPERATIONS</div>
                    <h1>Stock Movements</h1>
                    <p>
                        Record stock transactions and track movement between warehouses.
                    </p>
                </div>

                <button
                    className="secondary-button"
                    onClick={refreshAll}
                    disabled={loading || loadingDropdowns}
                >
                    <RefreshCw size={16} className={loading ? "spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="module-summary">
                <div className="summary-icon">
                    <History size={22} />
                </div>
                <div>
                    <span>Movement Records</span>
                    <strong>{movements.length}</strong>
                </div>
            </div>

            {notice && (
                <div className="module-notice">
                    <span>{notice}</span>
                    <button onClick={() => setNotice("")} aria-label="Dismiss">
                        <X size={16} />
                    </button>
                </div>
            )}

            {error && (
                <div className="module-error">
                    <AlertCircle size={17} />
                    <span>{error}</span>
                    <button onClick={() => setError("")} aria-label="Dismiss">
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="movement-operation-card">
                <div className="movement-tabs">
                    {movementTabs.map(tab => {
                        const Icon = tab.icon;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                className={`movement-tab ${activeTab === tab.id ? "active" : ""}`}
                                onClick={() => changeTab(tab.id)}
                            >
                                <Icon size={17} />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="movement-form-heading">
                    <div>
                        <h2>
                            {activeTab === "IN"
                                ? "Record Stock IN"
                                : activeTab === "OUT"
                                    ? "Record Stock OUT"
                                    : "Transfer Stock"}
                        </h2>

                        <p>
                            {activeTab === "IN"
                                ? "Add received stock to an existing inventory record."
                                : activeTab === "OUT"
                                    ? "Record stock issued or removed from inventory."
                                    : "Move stock between two existing warehouse inventory records."}
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="module-form-grid">
                        <label className="module-field field-full">
                            <span>Product *</span>
                            <select
                                value={form.productId}
                                onChange={event => updateField("productId", event.target.value)}
                                required
                                disabled={loadingDropdowns}
                            >
                                <option value="">
                                    {loadingDropdowns ? "Loading products..." : "Select Product"}
                                </option>

                                {products.map(product => (
                                    <option key={product.id} value={product.id}>
                                        {product.sku} - {product.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {activeTab === "TRANSFER" ? (
                            <>
                                <label className="module-field">
                                    <span>Source Warehouse *</span>
                                    <select
                                        value={form.sourceWarehouseId}
                                        onChange={event =>
                                            updateField("sourceWarehouseId", event.target.value)
                                        }
                                        required
                                        disabled={loadingDropdowns}
                                    >
                                        <option value="">Select Source</option>
                                        {warehouses.map(warehouse => (
                                            <option
                                                key={warehouse.id}
                                                value={warehouse.id}
                                                disabled={String(warehouse.id) === form.destinationWarehouseId}
                                            >
                                                {warehouse.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="module-field">
                                    <span>Destination Warehouse *</span>
                                    <select
                                        value={form.destinationWarehouseId}
                                        onChange={event =>
                                            updateField("destinationWarehouseId", event.target.value)
                                        }
                                        required
                                        disabled={loadingDropdowns}
                                    >
                                        <option value="">Select Destination</option>
                                        {warehouses.map(warehouse => (
                                            <option
                                                key={warehouse.id}
                                                value={warehouse.id}
                                                disabled={String(warehouse.id) === form.sourceWarehouseId}
                                            >
                                                {warehouse.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </>
                        ) : (
                            <label className="module-field field-full">
                                <span>Warehouse *</span>
                                <select
                                    value={form.warehouseId}
                                    onChange={event => updateField("warehouseId", event.target.value)}
                                    required
                                    disabled={loadingDropdowns}
                                >
                                    <option value="">Select Warehouse</option>
                                    {warehouses.map(warehouse => (
                                        <option key={warehouse.id} value={warehouse.id}>
                                            {warehouse.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}

                        <label className="module-field">
                            <span>Quantity *</span>
                            <input
                                type="number"
                                min="0.001"
                                step="0.001"
                                placeholder="Enter quantity"
                                value={form.quantity}
                                onChange={event => updateField("quantity", event.target.value)}
                                required
                            />
                        </label>

                        {activeTab !== "TRANSFER" && (
                            <>
                                <label className="module-field">
                                    <span>Reference Type</span>
                                    <select
                                        value={form.referenceType}
                                        onChange={event => updateField("referenceType", event.target.value)}
                                    >
                                        <option value="">Manual</option>
                                        <option value="PURCHASE_ORDER">Purchase Order</option>
                                        <option value="SALES_ORDER">Sales Order</option>
                                        <option value="ADJUSTMENT">Adjustment</option>
                                        <option value="RETURN">Return</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </label>

                                <label className="module-field">
                                    <span>Reference ID</span>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        placeholder="Optional reference ID"
                                        value={form.referenceId}
                                        onChange={event => updateField("referenceId", event.target.value)}
                                    />
                                </label>
                            </>
                        )}

                        <label className="module-field field-full">
                            <span>Notes</span>
                            <textarea
                                rows="3"
                                placeholder="Enter transaction notes..."
                                value={form.notes}
                                onChange={event => updateField("notes", event.target.value)}
                            />
                        </label>
                    </div>

                    {selectedProduct && (
                        <div className="movement-selection-info">
                            <Package size={17} />
                            <span>
                                Selected product: <strong>{selectedProduct.sku}</strong>
                                {" — "}{selectedProduct.name}
                            </span>
                        </div>
                    )}

                    {activeTab === "TRANSFER" &&
                        selectedSourceWarehouse &&
                        selectedDestinationWarehouse && (
                            <div className="movement-selection-info transfer-info">
                                <Warehouse size={17} />
                                <span>
                                    Transfer route: <strong>{selectedSourceWarehouse.name}</strong>
                                    {" → "}
                                    <strong>{selectedDestinationWarehouse.name}</strong>
                                </span>
                            </div>
                        )}

                    {activeTab !== "TRANSFER" && selectedWarehouse && (
                        <div className="movement-selection-info">
                            <Warehouse size={17} />
                            <span>
                                Selected warehouse: <strong>{selectedWarehouse.name}</strong>
                            </span>
                        </div>
                    )}

                    <div className="movement-form-footer">
                        <p>
                            <AlertCircle size={15} />
                            This operation updates inventory quantities immediately.
                        </p>

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={saving || loadingDropdowns || !user?.id}
                        >
                            {saving
                                ? "Processing..."
                                : activeTab === "IN"
                                    ? "Record Stock IN"
                                    : activeTab === "OUT"
                                        ? "Record Stock OUT"
                                        : "Complete Transfer"}
                        </button>
                    </div>
                </form>
            </div>

            <div className="movement-history-heading">
                <div>
                    <h2>Movement History</h2>
                    <p>Review inventory transactions recorded in StockWise.</p>
                </div>
            </div>

            <form className="movement-filter-toolbar" onSubmit={handleFilter}>
                <label>
                    <span>Product</span>
                    <select
                        value={productFilter}
                        onChange={event => setProductFilter(event.target.value)}
                    >
                        <option value="">All Products</option>
                        {products.map(product => (
                            <option key={product.id} value={product.id}>
                                {product.sku} - {product.name}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    <span>Warehouse</span>
                    <select
                        value={warehouseFilter}
                        onChange={event => setWarehouseFilter(event.target.value)}
                    >
                        <option value="">All Warehouses</option>
                        {warehouses.map(warehouse => (
                            <option key={warehouse.id} value={warehouse.id}>
                                {warehouse.name}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    <span>Movement Type</span>
                    <select
                        value={typeFilter}
                        onChange={event => setTypeFilter(event.target.value)}
                    >
                        <option value="">All Types</option>
                        <option value="IN">IN</option>
                        <option value="OUT">OUT</option>
                    </select>
                </label>

                <button className="primary-button" type="submit">
                    <Search size={16} />
                    Apply Filters
                </button>

                <button className="secondary-button" type="button" onClick={clearFilters}>
                    Clear
                </button>
            </form>

            <div className="module-table-card">
                <div className="module-table-scroll">
                    <table className="module-table movement-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Product SKU</th>
                                <th>Product</th>
                                <th>Warehouse</th>
                                <th>Movement</th>
                                <th>Quantity</th>
                                <th>Reference</th>
                                <th>Recorded By</th>
                                <th>Date &amp; Time</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={9} className="table-message">
                                        Loading movement history...
                                    </td>
                                </tr>
                            ) : movements.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="table-message">
                                        <History size={28} />
                                        <strong>No movement records found</strong>
                                        <span>
                                            Movement history will appear here after transactions are recorded.
                                        </span>
                                    </td>
                                </tr>
                            ) : (
                                movements.map(movement => (
                                    <tr key={movement.id}>
                                        <td>{movement.id}</td>
                                        <td>{movement.productSku || "—"}</td>
                                        <td>{movement.productName || "—"}</td>
                                        <td>{movement.warehouseName || "—"}</td>
                                        <td>
                                            <span className={`movement-badge ${getMovementClass(movement)}`}>
                                                {getMovementLabel(movement)}
                                            </span>
                                        </td>
                                        <td>
                                            <strong>
                                                {Number(movement.quantity).toLocaleString("en-IN")}
                                            </strong>
                                        </td>
                                        <td>{getReference(movement)}</td>
                                        <td>{movement.createdByName || "—"}</td>
                                        <td>{formatDate(movement.createdAt)}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="table-footer">
                    Showing {movements.length} movement records
                </div>
            </div>
        </section>
    );
}

export default StockMovements;
