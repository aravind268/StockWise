package com.stockwise.dto;

import java.math.BigDecimal;

public record OrderStatusSummaryResponse(
    String status,
    long orderCount,
    BigDecimal totalAmount
) {}