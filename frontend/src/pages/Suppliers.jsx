import MasterDataPage from "../components/MasterDataPage";
import { supplierApi } from "../services/api";

const config = {
    key: "suppliers",
    api: supplierApi,
    title: "Supplier Management",
    description: "Manage supplier contact details and maintain your procurement network.",
    singular: "Supplier",
    plural: "Suppliers",
    emptyForm: {
        name: "",
        email: "",
        phone: "",
        address: "",
    },
    fields: [
        { name: "name", label: "Supplier Name", required: true, maxLength: 150 },
        { name: "email", label: "Email Address", type: "email", maxLength: 150 },
        { name: "phone", label: "Phone Number", maxLength: 20 },
        { name: "address", label: "Address", type: "textarea", fullWidth: true },
    ],
    columns: [
        { key: "id", label: "ID" },
        { key: "name", label: "Supplier Name" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Phone" },
        { key: "address", label: "Address" },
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
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
    }),
    deleteLabel: "deactivate",
    deleteRecord: (id) => supplierApi.deactivate(id),
};

export default function Suppliers() {
    return <MasterDataPage config={config} />;
}
