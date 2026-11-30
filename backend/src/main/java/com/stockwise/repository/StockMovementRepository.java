package com.stockwise.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.stockwise.entity.StockMovement;

public interface StockMovementRepository
        extends JpaRepository<StockMovement, Long> {

    @Query("""
        SELECT sm FROM StockMovement sm
        JOIN FETCH sm.product p
        JOIN FETCH sm.warehouse w
        JOIN FETCH sm.createdBy u
        WHERE sm.id = :id
        """)
    Optional<StockMovement> findWithDetailsById(@Param("id") Long id);

    @Query("""
        SELECT sm FROM StockMovement sm
        JOIN FETCH sm.product p
        JOIN FETCH sm.warehouse w
        JOIN FETCH sm.createdBy u
        WHERE (:productId IS NULL OR p.id = :productId)
          AND (:warehouseId IS NULL OR w.id = :warehouseId)
          AND (:movementType IS NULL OR sm.movementType = :movementType)
        ORDER BY sm.createdAt DESC, sm.id DESC
        """)
    List<StockMovement> searchMovements(
        @Param("productId") Long productId,
        @Param("warehouseId") Long warehouseId,
        @Param("movementType") String movementType
    );
}