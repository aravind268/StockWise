package com.stockwise.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.*;

public record StockMovementRequest(

    @NotNull(message = "Product ID is required")
    @Positive(message = "Product ID must be positive")
    Long productId,

    @NotNull(message = "Warehouse ID is required")
    @Positive(message = "Warehouse ID must be positive")
    Long warehouseId,

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
    @Digits(integer = 9, fraction = 3,
            message = "Quantity can have at most 9 integer and 3 decimal places")
    BigDecimal quantity,

    @Size(max = 30, message = "Reference type cannot exceed 30 characters")
    String referenceType,

    @Positive(message = "Reference ID must be positive")
    Long referenceId,

    String notes,

    @NotNull(message = "Created by user ID is required")
    @Positive(message = "Created by user ID must be positive")
    Long createdBy
) {
}