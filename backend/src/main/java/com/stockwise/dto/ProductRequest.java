
package com.stockwise.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.*;

public record ProductRequest(

    @NotBlank(message = "SKU is required")
    @Size(max = 50, message = "SKU cannot exceed 50 characters")
    String sku,

    @NotBlank(message = "Product name is required")
    @Size(max = 150, message = "Product name cannot exceed 150 characters")
    String name,

    String description,

    @NotNull(message = "Category ID is required")
    @Positive(message = "Category ID must be positive")
    Long categoryId,

    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.0", message = "Unit price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Unit price can have at most 2 decimal places")
    BigDecimal unitPrice,

    @NotNull(message = "Cost price is required")
    @DecimalMin(value = "0.0", message = "Cost price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Cost price can have at most 2 decimal places")
    BigDecimal costPrice,

    @NotNull(message = "Reorder level is required")
    @DecimalMin(value = "0.0", message = "Reorder level cannot be negative")
    @Digits(integer = 9, fraction = 3, message = "Reorder level can have at most 3 decimal places")
    BigDecimal reorderLevel,

    @Size(max = 30, message = "Unit cannot exceed 30 characters")
    String unit

) {
}
