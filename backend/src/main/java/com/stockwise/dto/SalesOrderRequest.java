package com.stockwise.dto;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record SalesOrderRequest(
    @NotNull @Positive Long customerId,
    @NotNull @Positive Long warehouseId,
    @NotNull @Positive Long createdBy,
    @Size(max = 5000) String notes,
    @NotEmpty @Valid List<SalesOrderItemRequest> items
) {}