package com.stockwise.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.stockwise.dto.SupplierRequest;
import com.stockwise.dto.SupplierResponse;
import com.stockwise.service.SupplierService;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierController {

    private final SupplierService service;

    public SupplierController(SupplierService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<SupplierResponse> create(
            @Valid @RequestBody SupplierRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request));
    }

    @GetMapping
    public ResponseEntity<List<SupplierResponse>> getAll(
            @RequestParam(required = false) String search) {

        if (search == null || search.isBlank()) {
            return ResponseEntity.ok(service.getAll());
        }

        return ResponseEntity.ok(service.search(search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SupplierResponse> getById(
            @PathVariable Long id) {

        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SupplierResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody SupplierRequest request) {

        return ResponseEntity.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivate(@PathVariable Long id) {

        service.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}