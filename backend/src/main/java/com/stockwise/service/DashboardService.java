package com.stockwise.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.DashboardSummaryResponse;
import com.stockwise.dto.InventoryValuationResponse;
import com.stockwise.dto.LowStockResponse;
import com.stockwise.dto.MovementSummaryResponse;
import com.stockwise.dto.OrderStatusSummaryResponse;
import com.stockwise.dto.RecentStockMovementResponse;
import com.stockwise.dto.WarehouseStockResponse;
import com.stockwise.repository.DashboardRepository;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final DashboardRepository dashboardRepository;

    public DashboardService(DashboardRepository dashboardRepository) {
        this.dashboardRepository = dashboardRepository;
    }

    public DashboardSummaryResponse getDashboardSummary() {
        return dashboardRepository.getDashboardSummary();
    }

    public List<LowStockResponse> getLowStockProducts() {
        return dashboardRepository.getLowStockProducts();
    }

    public List<InventoryValuationResponse> getInventoryValuation() {
        return dashboardRepository.getInventoryValuation();
    }

    public List<WarehouseStockResponse> getWarehouseStock() {
        return dashboardRepository.getWarehouseStock();
    }

    public List<MovementSummaryResponse> getMovementSummary() {
        return dashboardRepository.getMovementSummary();
    }

    public List<RecentStockMovementResponse> getRecentMovements() {
        return dashboardRepository.getRecentMovements();
    }

    public List<OrderStatusSummaryResponse> getPurchaseOrderSummary() {
        return dashboardRepository.getPurchaseOrderSummary();
    }

    public List<OrderStatusSummaryResponse> getSalesOrderSummary() {
        return dashboardRepository.getSalesOrderSummary();
    }
}