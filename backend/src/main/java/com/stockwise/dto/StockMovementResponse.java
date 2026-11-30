package com.stockwise.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record StockMovementResponse(
    Long id,
    Long productId,
    String productSku,
    String productName,
    Long warehouseId,
    String warehouseName,
    String movementType,
    BigDecimal quantity,
    String referenceType,
    Long referenceId,
    String notes,
    Long createdBy,
    String createdByName,
    LocalDateTime createdAt
) {
}