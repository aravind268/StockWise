
package com.stockwise.dto;

import java.math.BigDecimal;

public record ProductResponse(
    Long id,
    String sku,
    String name,
    String description,
    Long categoryId,
    String categoryName,
    BigDecimal unitPrice,
    BigDecimal costPrice,
    BigDecimal reorderLevel,
    String unit,
    Boolean active
) {
}
