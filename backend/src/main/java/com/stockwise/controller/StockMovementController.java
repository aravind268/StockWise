package com.stockwise.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.stockwise.dto.*;
import com.stockwise.service.StockMovementService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/stock-movements")
public class StockMovementController {

    private final StockMovementService movementService;

    public StockMovementController(StockMovementService movementService) {
        this.movementService = movementService;
    }

    @PostMapping("/in")
    public ResponseEntity<StockMovementResponse> stockIn(
            @Valid @RequestBody StockMovementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(movementService.stockIn(request));
    }

    @PostMapping("/out")
    public ResponseEntity<StockMovementResponse> stockOut(
            @Valid @RequestBody StockMovementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(movementService.stockOut(request));
    }

    @PostMapping("/transfer")
    public ResponseEntity<List<StockMovementResponse>> transfer(
            @Valid @RequestBody StockTransferRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(movementService.transfer(request));
    }

    @GetMapping
    public ResponseEntity<List<StockMovementResponse>> getMovements(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String movementType) {
        return ResponseEntity.ok(
            movementService.getMovements(productId, warehouseId, movementType));
    }

    @GetMapping("/{id}")
    public ResponseEntity<StockMovementResponse> getMovementById(
            @PathVariable Long id) {
        return ResponseEntity.ok(movementService.getMovementById(id));
    }
}