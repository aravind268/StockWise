package com.stockwise.dto;

import java.math.BigDecimal;

public record GoodsReceiptItemResponse(
    Long id,
    Long purchaseOrderItemId,
    Long productId,
    String sku,
    String productName,
    BigDecimal quantityReceived
) {}