import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Plus, Pencil, Trash2, RefreshCw, X, Package } from "lucide-react";
import { categoryApi } from "../services/api";
import "../styles/modules.css";

function MasterDataPage({ config }) {
    const [records, setRecords] = useState([]);
    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(config.emptyForm);

    const loadRecords = useCallback(async (term = search) => {
        setLoading(true);
        setError("");

        try {
            const data = await config.api.getAll(term);
            setRecords(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [config.api, search]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadRecords("");
    }, [loadRecords]);

    useEffect(() => {
        if (config.key !== "products") return;

        categoryApi.getAll()
            .then((data) => setCategories(Array.isArray(data) ? data : []))
            .catch((err) => setError(err.message));
    }, [config.key]);

    const openCreate = () => {
        setEditingId(null);
        setForm({ ...config.emptyForm });
        setError("");
        setNotice("");
        setModalOpen(true);
    };

    const openEdit = (record) => {
        setEditingId(record.id);

        const values = {};
        config.fields.forEach((field) => {
            values[field.name] = record[field.name] ?? "";
        });

        setForm(values);
        setError("");
        setNotice("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;
        setModalOpen(false);
        setEditingId(null);
    };

    const updateField = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            const payload = config.toPayload(form);

            if (editingId) {
                await config.api.update(editingId, payload);
                setNotice(`${config.singular} updated successfully.`);
            } else {
                await config.api.create(payload);
                setNotice(`${config.singular} created successfully.`);
            }

            setModalOpen(false);
            setEditingId(null);
            await loadRecords();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (record) => {
        const action = config.deleteLabel || "delete";

        if (!window.confirm(
            `Are you sure you want to ${action} "${record.name}"?`
        )) return;

        setError("");
        setNotice("");

        try {
            await config.deleteRecord(record.id);
            setNotice(`${config.singular} ${action}d successfully.`);
            await loadRecords();
        } catch (err) {
            setError(err.message);
        }
    };

    const visibleFields = useMemo(() => config.fields, [config.fields]);

    return (
        <section className="module-page">
            <div className="module-heading">
                <div>
                    <div className="module-eyebrow">MASTER DATA</div>
                    <h1>{config.title}</h1>
                    <p>{config.description}</p>
                </div>

                <button className="primary-button" onClick={openCreate}>
                    <Plus size={18} />
                    Add {config.singular}
                </button>
            </div>

            <div className="module-summary">
                <div className="summary-icon"><Package size={22} /></div>
                <div>
                    <span>Total {config.plural}</span>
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
                <div className="module-search">
                    <Search size={18} />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") loadRecords(search);
                        }}
                        placeholder={`Search ${config.plural.toLowerCase()}...`}
                    />
                    {search && (
                        <button
                            onClick={() => {
                                setSearch("");
                                loadRecords("");
                            }}
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                <button
                    className="secondary-button"
                    onClick={() => loadRecords(search)}
                    disabled={loading}
                >
                    <RefreshCw size={16} className={loading ? "spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="module-table-card">
                <div className="module-table-scroll">
                    <table className="module-table">
                        <thead>
                            <tr>
                                {config.columns.map((column) => (
                                    <th key={column.key}>{column.label}</th>
                                ))}
                                <th className="actions-column">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={config.columns.length + 1} className="table-message">
                                        Loading {config.plural.toLowerCase()}...
                                    </td>
                                </tr>
                            ) : records.length === 0 ? (
                                <tr>
                                    <td colSpan={config.columns.length + 1} className="table-message">
                                        <Package size={28} />
                                        <strong>No {config.plural.toLowerCase()} found</strong>
                                        <span>Add your first {config.singular.toLowerCase()} or change your search.</span>
                                    </td>
                                </tr>
                            ) : (
                                records.map((record) => (
                                    <tr key={record.id}>
                                        {config.columns.map((column) => (
                                            <td key={column.key}>
                                                {column.render
                                                    ? column.render(record)
                                                    : (record[column.key] ?? "—")}
                                            </td>
                                        ))}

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
                                                    title={config.deleteLabel || "Delete"}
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
                    Showing {records.length} {config.plural.toLowerCase()}
                </div>
            </div>

            {modalOpen && (
                <div className="modal-backdrop" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) closeModal();
                }}>
                    <div className="module-modal">
                        <div className="modal-heading">
                            <div>
                                <span>{editingId ? "UPDATE RECORD" : "NEW RECORD"}</span>
                                <h2>{editingId ? `Edit ${config.singular}` : `Add ${config.singular}`}</h2>
                            </div>
                            <button className="icon-button" onClick={closeModal} aria-label="Close">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="module-form-grid">
                                {visibleFields.map((field) => (
                                    <label
                                        className={`module-field ${field.fullWidth ? "field-full" : ""}`}
                                        key={field.name}
                                    >
                                        <span>
                                            {field.label}
                                            {field.required && <b> *</b>}
                                        </span>

                                        {field.type === "select" ? (
                                            <select
                                                value={form[field.name] ?? ""}
                                                onChange={(event) => updateField(field.name, event.target.value)}
                                                required={field.required}
                                            >
                                                <option value="">Select {field.label}</option>
                                                {(field.options === "categories" ? categories : field.options).map((option) => (
                                                    <option key={option.id ?? option.value} value={option.id ?? option.value}>
                                                        {option.name ?? option.label}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : field.type === "textarea" ? (
                                            <textarea
                                                value={form[field.name] ?? ""}
                                                onChange={(event) => updateField(field.name, event.target.value)}
                                                required={field.required}
                                                maxLength={field.maxLength}
                                                rows={3}
                                            />
                                        ) : (
                                            <input
                                                type={field.type || "text"}
                                                value={form[field.name] ?? ""}
                                                onChange={(event) => updateField(field.name, event.target.value)}
                                                required={field.required}
                                                min={field.min}
                                                max={field.max}
                                                step={field.step}
                                                maxLength={field.maxLength}
                                                placeholder={field.placeholder || ""}
                                            />
                                        )}
                                    </label>
                                ))}
                            </div>

                            {error && <div className="module-error modal-error">{error}</div>}

                            <div className="modal-actions">
                                <button type="button" className="secondary-button" onClick={closeModal} disabled={saving}>
                                    Cancel
                                </button>
                                <button type="submit" className="primary-button" disabled={saving}>
                                    {saving ? "Saving..." : editingId ? "Save Changes" : `Create ${config.singular}`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}

export default MasterDataPage;
