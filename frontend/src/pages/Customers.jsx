import MasterDataPage from "../components/MasterDataPage";
import { customerApi } from "../services/api";

const config = {
    key: "customers",
    api: customerApi,
    title: "Customer Management",
    description: "Maintain customer contact information for accurate sales order processing.",
    singular: "Customer",
    plural: "Customers",
    emptyForm: {
        name: "",
        email: "",
        phone: "",
        address: "",
    },
    fields: [
        { name: "name", label: "Customer Name", required: true, maxLength: 150 },
        { name: "email", label: "Email Address", type: "email", maxLength: 150 },
        { name: "phone", label: "Phone Number", maxLength: 20 },
        { name: "address", label: "Address", type: "textarea", fullWidth: true },
    ],
    columns: [
        { key: "id", label: "ID" },
        { key: "name", label: "Customer Name" },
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
    deleteRecord: (id) => customerApi.deactivate(id),
};

export default function Customers() {
    return <MasterDataPage config={config} />;
}
