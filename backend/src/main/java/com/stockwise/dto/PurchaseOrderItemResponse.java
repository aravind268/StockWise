package com.stockwise.dto;

import java.math.BigDecimal;

public record PurchaseOrderItemResponse(
    Long id,
    Long productId,
    String sku,
    String productName,
    BigDecimal quantity,
    BigDecimal receivedQuantity,
    BigDecimal unitCost,
    BigDecimal subtotal
) {}