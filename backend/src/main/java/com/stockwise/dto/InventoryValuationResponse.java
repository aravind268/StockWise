package com.stockwise.dto;

import java.math.BigDecimal;

public record InventoryValuationResponse(
    Long productId,
    String sku,
    String productName,
    BigDecimal totalQuantity,
    BigDecimal costPrice,
    BigDecimal inventoryValue,
    BigDecimal unitPrice,
    BigDecimal potentialSalesValue
) {}