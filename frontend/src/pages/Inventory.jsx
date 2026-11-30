import { useCallback, useEffect, useState } from "react";
import {
    Search, Plus, Pencil, Trash2, RefreshCw, X, Package
} from "lucide-react";
import {
    inventoryApi,
    productApi,
    warehouseApi
} from "../services/api";
import "../styles/modules.css";

const emptyForm = {
    productId: "",
    warehouseId: "",
    quantity: "0"
};

function Inventory() {
    const [records, setRecords] = useState([]);
    const [products, setProducts] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ ...emptyForm });

    const loadInventory = useCallback(async (term = "") => {
        setLoading(true);
        setError("");

        try {
            const data = await inventoryApi.getAll(term);
            setRecords(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const loadDropdownData = useCallback(async () => {
        try {
            const [productData, warehouseData] = await Promise.all([
                productApi.getAll(),
                warehouseApi.getAll()
            ]);

            setProducts(Array.isArray(productData) ? productData : []);
            setWarehouses(Array.isArray(warehouseData) ? warehouseData : []);
        } catch (err) {
            setError(err.message);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadInventory();
        loadDropdownData();
    }, [loadInventory, loadDropdownData]);

    const updateField = (name, value) => {
        setForm(current => ({ ...current, [name]: value }));
    };

    const openCreate = () => {
        setEditingId(null);
        setForm({ ...emptyForm });
        setError("");
        setNotice("");
        setModalOpen(true);
    };

    const openEdit = (record) => {
        setEditingId(record.id);
        setForm({
            productId: String(record.productId),
            warehouseId: String(record.warehouseId),
            quantity: String(record.quantity)
        });
        setError("");
        setNotice("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;
        setModalOpen(false);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.productId || !form.warehouseId) {
            setError("Please select both a product and a warehouse.");
            return;
        }

        const quantity = Number(form.quantity);

        if (!Number.isFinite(quantity) || quantity < 0) {
            setError("Quantity must be zero or greater.");
            return;
        }

        const payload = {
            productId: Number(form.productId),
            warehouseId: Number(form.warehouseId),
            quantity
        };

        setSaving(true);
        setError("");
        setNotice("");

        try {
            if (editingId !== null) {
                await inventoryApi.update(editingId, payload);
                setNotice("Inventory record updated successfully.");
            } else {
                await inventoryApi.create(payload);
                setNotice("Inventory record created successfully.");
            }

            setModalOpen(false);
            setEditingId(null);
            await loadInventory(search);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (record) => {
        const confirmed = window.confirm(
            `Delete inventory record for ${record.productName} at ${record.warehouseName}?`
        );

        if (!confirmed) return;

        setError("");
        setNotice("");

        try {
            await inventoryApi.delete(record.id);
            setNotice("Inventory record deleted successfully.");
            await loadInventory(search);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleSearch = (event) => {
        event.preventDefault();
        loadInventory(search.trim());
    };

    const handleRefresh = async () => {
        await Promise.all([
            loadInventory(search),
            loadDropdownData()
        ]);
    };

    return (
        <section className="module-page">
            <div className="module-heading">
                <div>
                    <div className="module-eyebrow">INVENTORY CONTROL</div>
                    <h1>Inventory Management</h1>
                    <p>
                        Monitor product quantities across your warehouses.
                    </p>
                </div>

                <button className="primary-button" onClick={openCreate}>
                    <Plus size={18} />
                    Add Inventory
                </button>
            </div>

            <div className="module-summary">
                <div className="summary-icon">
                    <Package size={22} />
                </div>
                <div>
                    <span>Inventory Records</span>
                    <strong>{records.length}</strong>
                </div>
            </div>

            {notice && (
                <div className="module-notice">
                    {notice}
                    <button onClick={() => setNotice("")} aria-label="Dismiss">
                        <X size={16} />
                    </button>
                </div>
            )}

            {error && (
                <div className="module-error">
                    <span>{error}</span>
                    <button onClick={() => setError("")} aria-label="Dismiss">
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="module-toolbar">
                <form className="module-search" onSubmit={handleSearch}>
                    <Search size={18} />
                    <input
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        placeholder="Search inventory..."
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                loadInventory("");
                            }}
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                </form>

                <button
                    className="secondary-button"
                    onClick={handleRefresh}
                    disabled={loading}
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            <div className="module-table-card">
                <div className="module-table-scroll">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Product SKU</th>
                                <th>Product</th>
                                <th>Warehouse</th>
                                <th>Available Quantity</th>
                                <th>Last Updated</th>
                                <th className="actions-column">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="table-message">
                                        Loading inventory...
                                    </td>
                                </tr>
                            ) : records.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="table-message">
                                        <Package size={28} />
                                        <strong>No inventory records found</strong>
                                        <span>
                                            Add an inventory record or change your search.
                                        </span>
                                    </td>
                                </tr>
                            ) : (
                                records.map(record => (
                                    <tr key={record.id}>
                                        <td>{record.id}</td>
                                        <td>{record.productSku || "—"}</td>
                                        <td>{record.productName || "—"}</td>
                                        <td>{record.warehouseName || "—"}</td>
                                        <td>
                                            <strong>{Number(record.quantity).toLocaleString("en-IN")}</strong>
                                        </td>
                                        <td>
                                            {record.updatedAt
                                                ? new Date(record.updatedAt).toLocaleString("en-IN")
                                                : "—"}
                                        </td>
                                        <td>
                                            <div className="table-actions">
                                                <button
                                                    className="icon-button edit-action"
                                                    title="Edit"
                                                    onClick={() => openEdit(record)}
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    className="icon-button delete-action"
                                                    title="Delete"
                                                    onClick={() => handleDelete(record)}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="table-footer">
                    Showing {records.length} inventory records
                </div>
            </div>

            {modalOpen && (
                <div
                    className="modal-backdrop"
                    onMouseDown={event => {
                        if (event.target === event.currentTarget) closeModal();
                    }}
                >
                    <div className="module-modal">
                        <div className="modal-heading">
                            <div>
                                <span>
                                    {editingId !== null ? "UPDATE RECORD" : "NEW RECORD"}
                                </span>
                                <h2>
                                    {editingId !== null
                                        ? "Edit Inventory"
                                        : "Add Inventory"}
                                </h2>
                            </div>

                            <button
                                className="icon-button"
                                onClick={closeModal}
                                aria-label="Close"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="module-form-grid">
                                <label className="module-field field-full">
                                    <span>Product *</span>
                                    <select
                                        value={form.productId}
                                        onChange={event =>
                                            updateField("productId", event.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Select Product</option>
                                        {products
                                            .filter(product => product.active)
                                            .map(product => (
                                                <option key={product.id} value={product.id}>
                                                    {product.sku} - {product.name}
                                                </option>
                                            ))}
                                    </select>
                                </label>

                                <label className="module-field field-full">
                                    <span>Warehouse *</span>
                                    <select
                                        value={form.warehouseId}
                                        onChange={event =>
                                            updateField("warehouseId", event.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Select Warehouse</option>
                                        {warehouses
                                            .filter(warehouse => warehouse.active)
                                            .map(warehouse => (
                                                <option key={warehouse.id} value={warehouse.id}>
                                                    {warehouse.name}
                                                </option>
                                            ))}
                                    </select>
                                </label>

                                <label className="module-field field-full">
                                    <span>Quantity *</span>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.001"
                                        value={form.quantity}
                                        onChange={event =>
                                            updateField("quantity", event.target.value)
                                        }
                                        required
                                    />
                                </label>
                            </div>

                            {error && (
                                <div className="module-error modal-error">
                                    {error}
                                </div>
                            )}

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="primary-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId !== null
                                            ? "Save Changes"
                                            : "Create Inventory"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}

export default Inventory;
