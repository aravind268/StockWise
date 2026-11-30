package com.stockwise.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.stockwise.dto.WarehouseRequest;
import com.stockwise.dto.WarehouseResponse;
import com.stockwise.service.WarehouseService;

@RestController
@RequestMapping("/api/warehouses")
public class WarehouseController {

    private final WarehouseService warehouseService;

    public WarehouseController(WarehouseService warehouseService) {
        this.warehouseService = warehouseService;
    }

    @PostMapping
    public ResponseEntity<WarehouseResponse> createWarehouse(
            @Valid @RequestBody WarehouseRequest request) {

        WarehouseResponse response =
                warehouseService.createWarehouse(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping
    public ResponseEntity<List<WarehouseResponse>> getWarehouses(
            @RequestParam(required = false) String search) {

        List<WarehouseResponse> warehouses;

        if (search == null || search.isBlank()) {
            warehouses = warehouseService.getAllWarehouses();
        } else {
            warehouses = warehouseService.searchWarehouses(search);
        }

        return ResponseEntity.ok(warehouses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<WarehouseResponse> getWarehouseById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
            warehouseService.getWarehouseById(id)
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<WarehouseResponse> updateWarehouse(
            @PathVariable Long id,
            @Valid @RequestBody WarehouseRequest request) {

        return ResponseEntity.ok(
            warehouseService.updateWarehouse(id, request)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateWarehouse(
            @PathVariable Long id) {

        warehouseService.deactivateWarehouse(id);

        return ResponseEntity.noContent().build();
    }
}
