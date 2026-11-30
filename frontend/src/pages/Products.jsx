import MasterDataPage from "../components/MasterDataPage";
import { productApi } from "../services/api";

const config = {
    key: "products",
    api: productApi,
    title: "Product Management",
    description: "Manage your product catalogue, pricing and reorder levels.",
    singular: "Product",
    plural: "Products",
    emptyForm: {
        sku: "",
        name: "",
        description: "",
        categoryId: "",
        unitPrice: "",
        costPrice: "",
        reorderLevel: "0",
        unit: "pcs",
    },
    fields: [
        { name: "sku", label: "SKU", required: true, maxLength: 50, placeholder: "e.g. LAP-001" },
        { name: "name", label: "Product Name", required: true, maxLength: 150 },
        { name: "categoryId", label: "Category", type: "select", options: "categories", required: true },
        { name: "unit", label: "Unit", maxLength: 30, placeholder: "pcs, kg, box..." },
        { name: "costPrice", label: "Cost Price (₹)", type: "number", required: true, min: 0, step: "0.01" },
        { name: "unitPrice", label: "Selling Price (₹)", type: "number", required: true, min: 0, step: "0.01" },
        { name: "reorderLevel", label: "Reorder Level", type: "number", required: true, min: 0, step: "0.001" },
        { name: "description", label: "Description", type: "textarea", fullWidth: true },
    ],
    columns: [
        { key: "sku", label: "SKU" },
        { key: "name", label: "Product" },
        { key: "categoryName", label: "Category" },
        { key: "costPrice", label: "Cost Price", render: (row) => formatCurrency(row.costPrice) },
        { key: "unitPrice", label: "Selling Price", render: (row) => formatCurrency(row.unitPrice) },
        { key: "reorderLevel", label: "Reorder Level" },
        {
            key: "active",
            label: "Status",
            render: (row) => (
                <span className={`status-pill ${row.active ? "status-active" : "status-inactive"}`}>
                    {row.active ? "Active" : "Inactive"}
                </span>
            ),
        },
    ],
    toPayload: (form) => ({
        sku: form.sku.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        categoryId: Number(form.categoryId),
        unitPrice: Number(form.unitPrice),
        costPrice: Number(form.costPrice),
        reorderLevel: Number(form.reorderLevel),
        unit: form.unit.trim(),
    }),
    deleteLabel: "deactivate",
    deleteRecord: (id) => productApi.deactivate(id),
};

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(value || 0));
}

export default function Products() {
    return <MasterDataPage config={config} />;
}
