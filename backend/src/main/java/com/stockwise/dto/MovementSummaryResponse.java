package com.stockwise.dto;

import java.math.BigDecimal;

public record MovementSummaryResponse(
    String movementType,
    long movementCount,
    BigDecimal totalQuantity
) {}