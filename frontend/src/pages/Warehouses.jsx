import MasterDataPage from "../components/MasterDataPage";
import { warehouseApi } from "../services/api";

const config = {
    key: "warehouses",
    api: warehouseApi,
    title: "Warehouse Management",
    description: "Manage storage locations and distribution centres across your business.",
    singular: "Warehouse",
    plural: "Warehouses",
    emptyForm: {
        name: "",
        location: "",
    },
    fields: [
        { name: "name", label: "Warehouse Name", required: true, maxLength: 100 },
        { name: "location", label: "Location", maxLength: 255, placeholder: "City, area or full address" },
    ],
    columns: [
        { key: "id", label: "ID" },
        { key: "name", label: "Warehouse Name" },
        { key: "location", label: "Location" },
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
        location: form.location.trim(),
    }),
    deleteLabel: "deactivate",
    deleteRecord: (id) => warehouseApi.deactivate(id),
};

export default function Warehouses() {
    return <MasterDataPage config={config} />;
}
