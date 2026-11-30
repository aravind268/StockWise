package com.stockwise.dto;

import java.math.BigDecimal;
import jakarta.validation.constraints.*;

public record PurchaseOrderItemRequest(
    @NotNull @Positive Long productId,
    @NotNull @DecimalMin("0.001") @Digits(integer = 9, fraction = 3) BigDecimal quantity,
    @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal unitCost
) {}