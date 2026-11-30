package com.stockwise.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import com.stockwise.dto.PurchaseOrderRequest;
import com.stockwise.dto.PurchaseOrderResponse;
import com.stockwise.service.PurchaseOrderService;

@RestController
@RequestMapping("/api/purchase-orders")
public class PurchaseOrderController {

    private final PurchaseOrderService service;

    public PurchaseOrderController(PurchaseOrderService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseOrderResponse create(
            @Valid @RequestBody PurchaseOrderRequest request) {
        return service.create(request);
    }

    @GetMapping
    public List<PurchaseOrderResponse> getAll(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {

        if (status != null || search != null) {
            return service.search(status, search);
        }
        return service.getAll();
    }

    @GetMapping("/{id}")
    public PurchaseOrderResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PutMapping("/{id}")
    public PurchaseOrderResponse update(
            @PathVariable Long id,
            @Valid @RequestBody PurchaseOrderRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/approve")
    public PurchaseOrderResponse approve(
            @PathVariable Long id,
            @RequestParam Long approvedBy) {
        return service.approve(id, approvedBy);
    }

    @PatchMapping("/{id}/cancel")
    public PurchaseOrderResponse cancel(@PathVariable Long id) {
        return service.cancel(id);
    }
}