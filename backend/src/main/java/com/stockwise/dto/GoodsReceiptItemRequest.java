package com.stockwise.dto;

import java.math.BigDecimal;
import jakarta.validation.constraints.*;

public record GoodsReceiptItemRequest(
    @NotNull @Positive Long purchaseOrderItemId,
    @NotNull @DecimalMin("0.001") @Digits(integer = 9, fraction = 3) BigDecimal quantityReceived
) {}