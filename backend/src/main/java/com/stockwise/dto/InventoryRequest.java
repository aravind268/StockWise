package com.stockwise.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record InventoryRequest(

    @NotNull(message = "Product ID is required")
    @Positive(message = "Product ID must be positive")
    Long productId,

    @NotNull(message = "Warehouse ID is required")
    @Positive(message = "Warehouse ID must be positive")
    Long warehouseId,

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.000", message = "Quantity cannot be negative")
    @Digits(integer = 9, fraction = 3,
            message = "Quantity can have at most 9 integer and 3 decimal places")
    BigDecimal quantity

) {
}