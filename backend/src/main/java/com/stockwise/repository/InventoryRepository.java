package com.stockwise.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.stockwise.entity.Inventory;

public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    boolean existsByProduct_IdAndWarehouse_Id(Long productId, Long warehouseId);

    boolean existsByProduct_IdAndWarehouse_IdAndIdNot(
        Long productId, Long warehouseId, Long id
    );

    @Query("""
        SELECT i FROM Inventory i
        JOIN FETCH i.product p
        JOIN FETCH i.warehouse w
        ORDER BY p.name ASC, w.name ASC
        """)
    List<Inventory> findAllWithDetails();

    @Query("""
        SELECT i FROM Inventory i
        JOIN FETCH i.product p
        JOIN FETCH i.warehouse w
        WHERE i.id = :id
        """)
    Optional<Inventory> findWithDetailsById(@Param("id") Long id);

    @Query("""
        SELECT i FROM Inventory i
        JOIN FETCH i.product p
        JOIN FETCH i.warehouse w
        WHERE LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :keyword, '%'))
           OR LOWER(w.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
        ORDER BY p.name ASC, w.name ASC
        """)
    List<Inventory> searchWithDetails(@Param("keyword") String keyword);
    @org.springframework.data.jpa.repository.Lock(
        jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT i FROM Inventory i
        WHERE i.product.id = :productId
          AND i.warehouse.id = :warehouseId
        """)
    Optional<Inventory> findByProduct_IdAndWarehouse_IdForUpdate(
        @Param("productId") Long productId,
        @Param("warehouseId") Long warehouseId);
}