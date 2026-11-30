import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import {
    RefreshCw, IndianRupee, AlertTriangle, Warehouse, Package
} from "lucide-react";
import { reportApi } from "../services/api";

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#06b6d4", "#8b5cf6"];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const number = (value) => Number(value || 0).toLocaleString("en-IN");

const get = (obj, ...keys) => {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null) return obj[key];
  }
  return "";
};

const asArray = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

function ReportCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="report-stat-card">
      <div className={`report-stat-icon ${color}`}>
        <Icon size={21} />
      </div>
      <div className="report-stat-content">
        <span className="report-stat-title">{title}</span>
        <strong>{value}</strong>
        <small>{subtitle}</small>
      </div>
    </div>
  );
}

function Section({ title, subtitle, children, className = "" }) {
  return (
    <section className={`report-panel ${className}`}>
      <div className="report-panel-header">
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function EmptyState({ message = "No report data available." }) {
  return <div className="report-empty">{message}</div>;
}

export default function Reports() {
  const [reports, setReports] = useState({
    lowStock: [],
    valuation: [],
    warehouse: [],
    movement: [],
    recent: [],
    purchaseOrders: [],
    salesOrders: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        reportApi.lowStock(),
        reportApi.inventoryValuation(),
        reportApi.warehouseStock(),
        reportApi.movementSummary(),
        reportApi.recentMovements(),
        reportApi.purchaseOrderSummary(),
        reportApi.salesOrderSummary(),
      ]);

      const keys = [
        "lowStock",
        "valuation",
        "warehouse",
        "movement",
        "recent",
        "purchaseOrders",
        "salesOrders",
      ];

      const next = {};
      let failures = 0;

      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          next[keys[index]] = asArray(result.value);
        } else {
          next[keys[index]] = [];
          failures++;
        }
      });

      setReports(next);
      setLastUpdated(new Date());

      if (failures === results.length) {
        setError("Unable to load reports. Please check the backend connection.");
      } else if (failures > 0) {
        setError(`${failures} report(s) could not be loaded. The remaining reports are available.`);
      }
    } catch {
      setError("Unable to load reports. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadReports();
  }, []);

  const totalInventoryValue = reports.valuation.reduce(
    (sum, row) => sum + Number(get(row, "totalValue", "inventoryValue", "value", "stockValue") || 0),
    0
  );

  const totalStockUnits = reports.valuation.reduce(
    (sum, row) => sum + Number(get(row, "quantity", "totalQuantity", "stockQuantity", "totalStock") || 0),
    0
  );

  const lowStockCount = reports.lowStock.length;
  const warehouseCount = reports.warehouse.length;

  const warehouseChart = reports.warehouse.map((row) => ({
    name: get(row, "warehouseName", "name", "warehouse", "warehouse_name") || "Warehouse",
    stock: Number(get(row, "totalQuantity", "quantity", "stockQuantity", "totalStock") || 0),
    value: Number(get(row, "totalValue", "inventoryValue", "value") || 0),
  }));

  const movementChart = reports.movement.map((row) => ({
    name: get(row, "movementType", "type", "movement", "transactionType") || "Movement",
    count: Number(get(row, "count", "total", "movementCount", "quantity") || 0),
  }));

  const purchaseChart = reports.purchaseOrders.map((row) => ({
    name: get(row, "status", "orderStatus") || "Other",
    count: Number(get(row, "count", "total", "orderCount") || 0),
    value: Number(get(row, "totalValue", "amount", "value") || 0),
  }));

  const salesChart = reports.salesOrders.map((row) => ({
    name: get(row, "status", "orderStatus") || "Other",
    count: Number(get(row, "count", "total", "orderCount") || 0),
    value: Number(get(row, "totalValue", "amount", "value") || 0),
  }));

  return (
    <div className="reports-page">
      <div className="reports-page-header">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Monitor inventory, stock movements, warehouses and order performance.</p>
          {lastUpdated && (
            <span className="report-updated">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
        </div>
        <button className="report-refresh-button" onClick={loadReports} disabled={loading}>
          <RefreshCw size={16} className={loading ? "report-spin" : ""} />
          {loading ? "Refreshing..." : "Refresh Reports"}
        </button>
      </div>

      {error && <div className="report-alert">{error}</div>}

      <div className="reports-stat-grid">
        <ReportCard
          title="Inventory Valuation"
          value={money(totalInventoryValue)}
          subtitle="Total recorded stock value"
          icon={IndianRupee}
          color="purple"
        />
        <ReportCard
          title="Total Stock Units"
          value={number(totalStockUnits)}
          subtitle="Units across valuation records"
          icon={Package}
          color="blue"
        />
        <ReportCard
          title="Low Stock Items"
          value={number(lowStockCount)}
          subtitle="Products requiring attention"
          icon={AlertTriangle}
          color="orange"
        />
        <ReportCard
          title="Warehouses"
          value={number(warehouseCount)}
          subtitle="Warehouses with report records"
          icon={Warehouse}
          color="green"
        />
      </div>

      <div className="reports-chart-grid">
        <Section title="Warehouse Stock" subtitle="Stock quantity by warehouse">
          {loading && !reports.warehouse.length ? (
            <EmptyState message="Loading warehouse report..." />
          ) : warehouseChart.length ? (
            <div className="report-chart">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={warehouseChart} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" angle={-15} textAnchor="end" interval={0} height={65} />
                  <YAxis />
                  <Tooltip formatter={(value) => number(value)} />
                  <Bar dataKey="stock" name="Stock Quantity" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState />}
        </Section>

        <Section title="Stock Movement Summary" subtitle="Movement activity by transaction type">
          {loading && !reports.movement.length ? (
            <EmptyState message="Loading movement report..." />
          ) : movementChart.length ? (
            <div className="report-chart">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={movementChart}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    outerRadius={105}
                    innerRadius={55}
                    paddingAngle={3}
                    label
                  >
                    {movementChart.map((entry, index) => (
                      <Cell key={entry.name + index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState />}
        </Section>
      </div>

      <div className="reports-chart-grid">
        <Section title="Purchase Order Summary" subtitle="Purchase orders grouped by status">
          {purchaseChart.length ? (
            <div className="report-chart">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={purchaseChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Orders" fill="#10b981" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState />}
        </Section>

        <Section title="Sales Order Summary" subtitle="Sales orders grouped by status">
          {salesChart.length ? (
            <div className="report-chart">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={salesChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Orders" fill="#f59e0b" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState />}
        </Section>
      </div>

      <Section title="Low Stock Report" subtitle="Products that have reached their stock threshold">
        {reports.lowStock.length ? (
          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Current Stock</th>
                  <th>Reorder Level</th>
                  <th>Warehouse</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {reports.lowStock.map((row, index) => {
                  const stock = Number(get(row, "currentStock", "quantity", "stockQuantity", "availableQuantity") || 0);
                  const reorder = Number(get(row, "reorderLevel", "minimumStock", "minStock") || 0);
                  return (
                    <tr key={get(row, "productId", "id") || index}>
                      <td>{get(row, "productName", "name") || "—"}</td>
                      <td>{get(row, "sku", "productCode") || "—"}</td>
                      <td>{number(stock)}</td>
                      <td>{number(reorder)}</td>
                      <td>{get(row, "warehouseName", "warehouse") || "—"}</td>
                      <td><span className="report-status warning">Low Stock</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <EmptyState message={loading ? "Loading low-stock report..." : "No low-stock products found."} />}
      </Section>

      <Section title="Inventory Valuation" subtitle="Product-level stock quantity and value">
        {reports.valuation.length ? (
          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Quantity</th>
                  <th>Unit Cost</th>
                  <th>Total Value</th>
                </tr>
              </thead>
              <tbody>
                {reports.valuation.map((row, index) => (
                  <tr key={get(row, "productId", "id") || index}>
                    <td>{get(row, "productName", "name") || "—"}</td>
                    <td>{get(row, "sku", "productCode") || "—"}</td>
                    <td>{number(get(row, "quantity", "totalQuantity", "stockQuantity"))}</td>
                    <td>{money(get(row, "unitCost", "costPrice", "averageCost"))}</td>
                    <td className="report-value">{money(get(row, "totalValue", "inventoryValue", "value", "stockValue"))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState message={loading ? "Loading valuation report..." : "No valuation data found."} />}
      </Section>

      <Section title="Recent Stock Movements" subtitle="Latest stock activity">
        {reports.recent.length ? (
          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Quantity</th>
                  <th>Warehouse</th>
                  <th>Reference</th>
                </tr>
              </thead>
              <tbody>
                {reports.recent.map((row, index) => {
                  const type = String(get(row, "movementType", "type", "transactionType") || "").toUpperCase();
                  const quantity = get(row, "quantity", "movementQuantity");
                  return (
                    <tr key={get(row, "id", "movementId") || index}>
                      <td>{get(row, "movementDate", "createdAt", "date") ? new Date(get(row, "movementDate", "createdAt", "date")).toLocaleDateString() : "—"}</td>
                      <td>{get(row, "productName", "name") || "—"}</td>
                      <td>
                        <span className={`report-movement-type ${type.includes("IN") ? "in" : type.includes("OUT") ? "out" : "transfer"}`}>
                          {type || "—"}
                        </span>
                      </td>
                      <td>{number(quantity)}</td>
                      <td>{get(row, "warehouseName", "warehouse", "sourceWarehouseName") || "—"}</td>
                      <td>
  {get(row, "referenceType")
    ? `${String(get(row, "referenceType")).replaceAll("_", " ")}${get(row, "referenceId") != null ? ` #${get(row, "referenceId")}` : ""}`
    : "—"}
</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <EmptyState message={loading ? "Loading movements..." : "No recent stock movements."} />}
      </Section>
    </div>
  );
}
