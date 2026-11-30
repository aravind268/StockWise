package com.stockwise.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record PurchaseOrderResponse(
    Long id,
    Long supplierId,
    String supplierName,
    Long createdById,
    String createdByName,
    Long approvedById,
    String approvedByName,
    LocalDate orderDate,
    LocalDate expectedDate,
    String status,
    BigDecimal totalAmount,
    String notes,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    List<PurchaseOrderItemResponse> items
) {}