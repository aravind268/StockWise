package com.stockwise.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.stockwise.dto.GoodsReceiptRequest;
import com.stockwise.dto.GoodsReceiptResponse;
import com.stockwise.service.GoodsReceiptService;

import jakarta.validation.Valid;

@RestController
public class GoodsReceiptController {

    private final GoodsReceiptService service;

    public GoodsReceiptController(GoodsReceiptService service) {
        this.service = service;
    }

    @PostMapping("/api/purchase-orders/{id}/receipts")
    @ResponseStatus(HttpStatus.CREATED)
    public GoodsReceiptResponse receive(
            @PathVariable Long id,
            @Valid @RequestBody GoodsReceiptRequest request) {
        return service.receive(id, request);
    }

    @GetMapping("/api/purchase-orders/{id}/receipts")
    public List<GoodsReceiptResponse> getByPurchaseOrder(
            @PathVariable Long id) {
        return service.getByPurchaseOrder(id);
    }

    @GetMapping("/api/goods-receipts/{id}")
    public GoodsReceiptResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }
}