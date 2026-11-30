package com.stockwise.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import com.stockwise.dto.SalesOrderRequest;
import com.stockwise.dto.SalesOrderResponse;
import com.stockwise.service.SalesOrderService;

@RestController
@RequestMapping("/api/sales-orders")
public class SalesOrderController {

    private final SalesOrderService service;

    public SalesOrderController(SalesOrderService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SalesOrderResponse create(
            @Valid @RequestBody SalesOrderRequest request) {
        return service.create(request);
    }

    @GetMapping
    public List<SalesOrderResponse> getAll(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {

        if (status != null || search != null) {
            return service.search(status, search);
        }
        return service.getAll();
    }

    @GetMapping("/{id}")
    public SalesOrderResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PutMapping("/{id}")
    public SalesOrderResponse update(
            @PathVariable Long id,
            @Valid @RequestBody SalesOrderRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/confirm")
    public SalesOrderResponse confirm(
            @PathVariable Long id,
            @RequestParam Long confirmedBy) {
        return service.confirm(id, confirmedBy);
    }

    @PatchMapping("/{id}/cancel")
    public SalesOrderResponse cancel(
            @PathVariable Long id,
            @RequestParam Long cancelledBy) {
        return service.cancel(id, cancelledBy);
    }
}