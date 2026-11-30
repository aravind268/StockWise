package com.stockwise.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.stockwise.entity.GoodsReceiptItem;

public interface GoodsReceiptItemRepository extends JpaRepository<GoodsReceiptItem, Long> {
    List<GoodsReceiptItem> findByGoodsReceipt_Id(Long goodsReceiptId);
}