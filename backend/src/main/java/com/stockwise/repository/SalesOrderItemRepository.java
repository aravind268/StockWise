package com.stockwise.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.stockwise.entity.SalesOrderItem;

public interface SalesOrderItemRepository
        extends JpaRepository<SalesOrderItem, Long> {

    List<SalesOrderItem> findBySalesOrder_IdOrderByIdAsc(Long salesOrderId);
}