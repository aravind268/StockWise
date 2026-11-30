package com.stockwise.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.stockwise.entity.PurchaseOrder;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @Query("""
        SELECT DISTINCT po FROM PurchaseOrder po
        JOIN FETCH po.supplier s
        JOIN FETCH po.createdBy u
        LEFT JOIN FETCH po.approvedBy a
        ORDER BY po.createdAt DESC
        """)
    List<PurchaseOrder> findAllWithDetails();

    @Query("""
        SELECT DISTINCT po FROM PurchaseOrder po
        JOIN FETCH po.supplier s
        JOIN FETCH po.createdBy u
        LEFT JOIN FETCH po.approvedBy a
        WHERE po.id = :id
        """)
    Optional<PurchaseOrder> findWithDetailsById(@Param("id") Long id);

    @Query("""
        SELECT DISTINCT po FROM PurchaseOrder po
        JOIN FETCH po.supplier s
        JOIN FETCH po.createdBy u
        LEFT JOIN FETCH po.approvedBy a
        WHERE (:status IS NULL OR po.status = :status)
          AND (:keyword IS NULL OR
               LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
               CAST(po.id AS string) LIKE CONCAT('%', :keyword, '%'))
        ORDER BY po.createdAt DESC
        """)
    List<PurchaseOrder> search(
        @Param("status") String status,
        @Param("keyword") String keyword
    );
}