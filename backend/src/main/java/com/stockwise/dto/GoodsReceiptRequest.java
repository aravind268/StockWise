package com.stockwise.dto;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record GoodsReceiptRequest(
    @NotNull @Positive Long warehouseId,
    @NotNull @Positive Long receivedBy,
    @Size(max = 5000) String notes,
    @NotEmpty @Valid List<GoodsReceiptItemRequest> items
) {}