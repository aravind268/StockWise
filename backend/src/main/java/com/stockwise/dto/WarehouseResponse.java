package com.stockwise.dto;

import java.time.LocalDateTime;

public record WarehouseResponse(
    Long id,
    String name,
    String location,
    Boolean active,
    LocalDateTime createdAt
) {
}
