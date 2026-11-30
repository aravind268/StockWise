package com.stockwise.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RecentStockMovementResponse(
    Long id,
    String sku,
    String productName,
    String warehouseName,
    String movementType,
    BigDecimal quantity,
    String referenceType,
    Long referenceId,
    String createdByName,
    LocalDateTime createdAt
) {}