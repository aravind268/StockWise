package com.stockwise.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record SalesOrderResponse(
    Long id,
    Long customerId,
    String customerName,
    Long warehouseId,
    String warehouseName,
    Long createdById,
    String createdByName,
    LocalDateTime orderDate,
    String status,
    BigDecimal totalAmount,
    String notes,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    List<SalesOrderItemResponse> items
) {}