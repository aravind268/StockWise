package com.stockwise.dto;

import java.math.BigDecimal;

public record WarehouseStockResponse(
    Long warehouseId,
    String warehouseName,
    String location,
    long productCount,
    BigDecimal totalQuantity,
    BigDecimal inventoryValue
) {}