package com.stockwise.repository;

import java.sql.Timestamp;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.stockwise.dto.DashboardSummaryResponse;
import com.stockwise.dto.InventoryValuationResponse;
import com.stockwise.dto.LowStockResponse;
import com.stockwise.dto.MovementSummaryResponse;
import com.stockwise.dto.OrderStatusSummaryResponse;
import com.stockwise.dto.RecentStockMovementResponse;
import com.stockwise.dto.WarehouseStockResponse;

@Repository
public class DashboardRepository {

    private final JdbcTemplate jdbcTemplate;

    public DashboardRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public DashboardSummaryResponse getDashboardSummary() {
        String sql = """
            SELECT
                (SELECT COUNT(*) FROM products WHERE active = 1) AS total_products,
                (SELECT COUNT(*) FROM categories) AS total_categories,
                (SELECT COUNT(*) FROM suppliers WHERE active = 1) AS total_suppliers,
                (SELECT COUNT(*) FROM customers WHERE active = 1) AS total_customers,
                (SELECT COUNT(*) FROM warehouses WHERE active = 1) AS total_warehouses,
                (
                    SELECT COALESCE(SUM(i.quantity), 0)
                    FROM inventory i
                    JOIN products p ON p.id = i.product_id AND p.active = 1
                    JOIN warehouses w ON w.id = i.warehouse_id AND w.active = 1
                ) AS total_stock_quantity,
                (
                    SELECT COALESCE(SUM(i.quantity * p.cost_price), 0)
                    FROM inventory i
                    JOIN products p ON p.id = i.product_id AND p.active = 1
                    JOIN warehouses w ON w.id = i.warehouse_id AND w.active = 1
                ) AS inventory_cost_value,
                (
                    SELECT COUNT(*)
                    FROM (
                        SELECT p.id
                        FROM products p
                        LEFT JOIN inventory i ON i.product_id = p.id
                        LEFT JOIN warehouses w ON w.id = i.warehouse_id AND w.active = 1
                        WHERE p.active = 1 AND p.reorder_level IS NOT NULL
                        GROUP BY p.id, p.reorder_level
                        HAVING COALESCE(SUM(
                            CASE WHEN w.id IS NOT NULL THEN i.quantity ELSE 0 END
                        ), 0) <= p.reorder_level
                    ) low_stock
                ) AS low_stock_products,
                (
                    SELECT COUNT(*) FROM purchase_orders
                    WHERE status IN ('PENDING', 'APPROVED', 'PARTIALLY_RECEIVED')
                ) AS pending_purchase_orders,
                (
                    SELECT COUNT(*) FROM sales_orders WHERE status = 'CONFIRMED'
                ) AS confirmed_sales_orders,
                (
                    SELECT COALESCE(SUM(total_amount), 0)
                    FROM purchase_orders WHERE status <> 'CANCELLED'
                ) AS purchase_order_value,
                (
                    SELECT COALESCE(SUM(total_amount), 0)
                    FROM sales_orders WHERE status = 'CONFIRMED'
                ) AS sales_order_value
            """;

        return jdbcTemplate.queryForObject(sql, (rs, rowNum) ->
            new DashboardSummaryResponse(
                rs.getLong("total_products"),
                rs.getLong("total_categories"),
                rs.getLong("total_suppliers"),
                rs.getLong("total_customers"),
                rs.getLong("total_warehouses"),
                rs.getBigDecimal("total_stock_quantity"),
                rs.getBigDecimal("inventory_cost_value"),
                rs.getLong("low_stock_products"),
                rs.getLong("pending_purchase_orders"),
                rs.getLong("confirmed_sales_orders"),
                rs.getBigDecimal("purchase_order_value"),
                rs.getBigDecimal("sales_order_value")
            )
        );
    }

    public List<LowStockResponse> getLowStockProducts() {
        String sql = """
            SELECT
                p.id AS product_id,
                p.sku,
                p.name AS product_name,
                c.name AS category_name,
                p.reorder_level,
                COALESCE(SUM(
                    CASE WHEN w.id IS NOT NULL THEN i.quantity ELSE 0 END
                ), 0) AS total_quantity,
                p.unit
            FROM products p
            JOIN categories c ON c.id = p.category_id
            LEFT JOIN inventory i ON i.product_id = p.id
            LEFT JOIN warehouses w ON w.id = i.warehouse_id AND w.active = 1
            WHERE p.active = 1 AND p.reorder_level IS NOT NULL
            GROUP BY p.id, p.sku, p.name, c.name, p.reorder_level, p.unit
            HAVING total_quantity <= p.reorder_level
            ORDER BY total_quantity ASC, p.name ASC
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new LowStockResponse(
                rs.getLong("product_id"),
                rs.getString("sku"),
                rs.getString("product_name"),
                rs.getString("category_name"),
                rs.getBigDecimal("reorder_level"),
                rs.getBigDecimal("total_quantity"),
                rs.getString("unit")
            )
        );
    }

    public List<InventoryValuationResponse> getInventoryValuation() {
        String sql = """
            SELECT
                p.id AS product_id,
                p.sku,
                p.name AS product_name,
                COALESCE(SUM(
                    CASE WHEN w.id IS NOT NULL THEN i.quantity ELSE 0 END
                ), 0) AS total_quantity,
                p.cost_price,
                COALESCE(SUM(
                    CASE WHEN w.id IS NOT NULL THEN i.quantity * p.cost_price ELSE 0 END
                ), 0) AS inventory_value,
                p.unit_price,
                COALESCE(SUM(
                    CASE WHEN w.id IS NOT NULL THEN i.quantity * p.unit_price ELSE 0 END
                ), 0) AS potential_sales_value
            FROM products p
            LEFT JOIN inventory i ON i.product_id = p.id
            LEFT JOIN warehouses w ON w.id = i.warehouse_id AND w.active = 1
            WHERE p.active = 1
            GROUP BY p.id, p.sku, p.name, p.cost_price, p.unit_price
            ORDER BY p.name ASC
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new InventoryValuationResponse(
                rs.getLong("product_id"),
                rs.getString("sku"),
                rs.getString("product_name"),
                rs.getBigDecimal("total_quantity"),
                rs.getBigDecimal("cost_price"),
                rs.getBigDecimal("inventory_value"),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("potential_sales_value")
            )
        );
    }

    public List<WarehouseStockResponse> getWarehouseStock() {
        String sql = """
            SELECT
                w.id AS warehouse_id,
                w.name AS warehouse_name,
                w.location,
                COUNT(DISTINCT CASE WHEN p.active = 1 THEN p.id END) AS product_count,
                COALESCE(SUM(
                    CASE WHEN p.active = 1 THEN i.quantity ELSE 0 END
                ), 0) AS total_quantity,
                COALESCE(SUM(
                    CASE WHEN p.active = 1 THEN i.quantity * p.cost_price ELSE 0 END
                ), 0) AS inventory_value
            FROM warehouses w
            LEFT JOIN inventory i ON i.warehouse_id = w.id
            LEFT JOIN products p ON p.id = i.product_id
            WHERE w.active = 1
            GROUP BY w.id, w.name, w.location
            ORDER BY w.name ASC
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new WarehouseStockResponse(
                rs.getLong("warehouse_id"),
                rs.getString("warehouse_name"),
                rs.getString("location"),
                rs.getLong("product_count"),
                rs.getBigDecimal("total_quantity"),
                rs.getBigDecimal("inventory_value")
            )
        );
    }

    public List<MovementSummaryResponse> getMovementSummary() {
        String sql = """
            SELECT movement_type,
                   COUNT(*) AS movement_count,
                   COALESCE(SUM(quantity), 0) AS total_quantity
            FROM stock_movements
            GROUP BY movement_type
            ORDER BY movement_type
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new MovementSummaryResponse(
                rs.getString("movement_type"),
                rs.getLong("movement_count"),
                rs.getBigDecimal("total_quantity")
            )
        );
    }

    public List<RecentStockMovementResponse> getRecentMovements() {
        String sql = """
            SELECT
                sm.id,
                p.sku,
                p.name AS product_name,
                w.name AS warehouse_name,
                sm.movement_type,
                sm.quantity,
                sm.reference_type,
                sm.reference_id,
                u.name AS created_by_name,
                sm.created_at
            FROM stock_movements sm
            JOIN products p ON p.id = sm.product_id
            JOIN warehouses w ON w.id = sm.warehouse_id
            JOIN users u ON u.id = sm.created_by
            ORDER BY sm.created_at DESC, sm.id DESC
            LIMIT 10
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Timestamp createdAt = rs.getTimestamp("created_at");
            return new RecentStockMovementResponse(
                rs.getLong("id"),
                rs.getString("sku"),
                rs.getString("product_name"),
                rs.getString("warehouse_name"),
                rs.getString("movement_type"),
                rs.getBigDecimal("quantity"),
                rs.getString("reference_type"),
                rs.getObject("reference_id", Long.class),
                rs.getString("created_by_name"),
                createdAt == null ? null : createdAt.toLocalDateTime()
            );
        });
    }

    public List<OrderStatusSummaryResponse> getPurchaseOrderSummary() {
        String sql = """
            SELECT status,
                   COUNT(*) AS order_count,
                   COALESCE(SUM(total_amount), 0) AS total_amount
            FROM purchase_orders
            GROUP BY status
            ORDER BY status
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new OrderStatusSummaryResponse(
                rs.getString("status"),
                rs.getLong("order_count"),
                rs.getBigDecimal("total_amount")
            )
        );
    }

    public List<OrderStatusSummaryResponse> getSalesOrderSummary() {
        String sql = """
            SELECT status,
                   COUNT(*) AS order_count,
                   COALESCE(SUM(total_amount), 0) AS total_amount
            FROM sales_orders
            GROUP BY status
            ORDER BY status
            """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new OrderStatusSummaryResponse(
                rs.getString("status"),
                rs.getLong("order_count"),
                rs.getBigDecimal("total_amount")
            )
        );
    }
}