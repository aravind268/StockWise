import MasterDataPage from "../components/MasterDataPage";
import { categoryApi } from "../services/api";

const config = {
    key: "categories",
    api: categoryApi,
    title: "Category Management",
    description: "Organise products into clear categories for easier inventory management.",
    singular: "Category",
    plural: "Categories",
    emptyForm: {
        name: "",
        description: "",
    },
    fields: [
        { name: "name", label: "Category Name", required: true, maxLength: 100 },
        { name: "description", label: "Description", type: "textarea", fullWidth: true },
    ],
    columns: [
        { key: "id", label: "ID" },
        { key: "name", label: "Category Name" },
        { key: "description", label: "Description" },
    ],
    toPayload: (form) => ({
        name: form.name.trim(),
        description: form.description.trim(),
    }),
    deleteLabel: "delete",
    deleteRecord: (id) => categoryApi.delete(id),
};

export default function Categories() {
    return <MasterDataPage config={config} />;
}
