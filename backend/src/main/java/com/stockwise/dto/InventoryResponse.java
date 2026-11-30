package com.stockwise.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record InventoryResponse(
    Long id,
    Long productId,
    String productSku,
    String productName,
    Long warehouseId,
    String warehouseName,
    BigDecimal quantity,
    LocalDateTime updatedAt
) {
}