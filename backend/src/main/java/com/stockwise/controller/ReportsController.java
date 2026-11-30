package com.stockwise.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.stockwise.dto.InventoryValuationResponse;
import com.stockwise.dto.LowStockResponse;
import com.stockwise.dto.MovementSummaryResponse;
import com.stockwise.dto.OrderStatusSummaryResponse;
import com.stockwise.dto.RecentStockMovementResponse;
import com.stockwise.dto.WarehouseStockResponse;
import com.stockwise.service.DashboardService;

@RestController
@RequestMapping("/api/reports")
public class ReportsController {

    private final DashboardService dashboardService;

    public ReportsController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<LowStockResponse>> getLowStockReport() {
        return ResponseEntity.ok(dashboardService.getLowStockProducts());
    }

    @GetMapping("/inventory-valuation")
    public ResponseEntity<List<InventoryValuationResponse>> getInventoryValuation() {
        return ResponseEntity.ok(dashboardService.getInventoryValuation());
    }

    @GetMapping("/warehouse-stock")
    public ResponseEntity<List<WarehouseStockResponse>> getWarehouseStock() {
        return ResponseEntity.ok(dashboardService.getWarehouseStock());
    }

    @GetMapping("/stock-movements/summary")
    public ResponseEntity<List<MovementSummaryResponse>> getMovementSummary() {
        return ResponseEntity.ok(dashboardService.getMovementSummary());
    }

    @GetMapping("/stock-movements/recent")
    public ResponseEntity<List<RecentStockMovementResponse>> getRecentMovements() {
        return ResponseEntity.ok(dashboardService.getRecentMovements());
    }

    @GetMapping("/purchase-orders/summary")
    public ResponseEntity<List<OrderStatusSummaryResponse>> getPurchaseOrderSummary() {
        return ResponseEntity.ok(dashboardService.getPurchaseOrderSummary());
    }

    @GetMapping("/sales-orders/summary")
    public ResponseEntity<List<OrderStatusSummaryResponse>> getSalesOrderSummary() {
        return ResponseEntity.ok(dashboardService.getSalesOrderSummary());
    }
}