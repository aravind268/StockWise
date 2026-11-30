package com.stockwise.dto;

import java.time.LocalDate;
import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record PurchaseOrderRequest(
    @NotNull @Positive Long supplierId,
    @NotNull @Positive Long createdBy,
    @NotNull LocalDate orderDate,
    LocalDate expectedDate,
    @Size(max = 5000) String notes,
    @NotEmpty @Valid List<PurchaseOrderItemRequest> items
) {}