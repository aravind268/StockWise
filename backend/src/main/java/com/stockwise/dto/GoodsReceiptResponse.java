package com.stockwise.dto;

import java.time.LocalDateTime;
import java.util.List;

public record GoodsReceiptResponse(
    Long id,
    Long purchaseOrderId,
    Long warehouseId,
    String warehouseName,
    Long receivedById,
    String receivedByName,
    LocalDateTime receiptDate,
    String notes,
    List<GoodsReceiptItemResponse> items
) {}