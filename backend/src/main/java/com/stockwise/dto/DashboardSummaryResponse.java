package com.stockwise.dto;

import java.math.BigDecimal;

public record DashboardSummaryResponse(
    long totalProducts,
    long totalCategories,
    long totalSuppliers,
    long totalCustomers,
    long totalWarehouses,
    BigDecimal totalStockQuantity,
    BigDecimal inventoryCostValue,
    long lowStockProducts,
    long pendingPurchaseOrders,
    long confirmedSalesOrders,
    BigDecimal purchaseOrderValue,
    BigDecimal salesOrderValue
) {}