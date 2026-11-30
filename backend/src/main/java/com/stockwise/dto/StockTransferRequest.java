package com.stockwise.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.*;

public record StockTransferRequest(

    @NotNull(message = "Product ID is required")
    @Positive(message = "Product ID must be positive")
    Long productId,

    @NotNull(message = "Source warehouse ID is required")
    @Positive(message = "Source warehouse ID must be positive")
    Long sourceWarehouseId,

    @NotNull(message = "Destination warehouse ID is required")
    @Positive(message = "Destination warehouse ID must be positive")
    Long destinationWarehouseId,

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
    @Digits(integer = 9, fraction = 3,
            message = "Quantity can have at most 9 integer and 3 decimal places")
    BigDecimal quantity,

    String notes,

    @NotNull(message = "Created by user ID is required")
    @Positive(message = "Created by user ID must be positive")
    Long createdBy
) {
}