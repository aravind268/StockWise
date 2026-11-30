package com.stockwise.dto;

import java.time.LocalDateTime;

public record SupplierResponse(
    Long id,
    String name,
    String email,
    String phone,
    String address,
    Boolean active,
    LocalDateTime createdAt
) {
}