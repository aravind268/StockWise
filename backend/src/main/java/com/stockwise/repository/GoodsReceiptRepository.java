package com.stockwise.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.stockwise.entity.GoodsReceipt;

public interface GoodsReceiptRepository extends JpaRepository<GoodsReceipt, Long> {
    List<GoodsReceipt> findByPurchaseOrder_IdOrderByReceiptDateDesc(Long purchaseOrderId);
}