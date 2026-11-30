package com.stockwise.dto;

import java.math.BigDecimal;

public record LowStockResponse(
    Long productId,
    String sku,
    String productName,
    String categoryName,
    BigDecimal reorderLevel,
    BigDecimal totalQuantity,
    String unit
) {}