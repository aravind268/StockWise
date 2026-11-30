package com.stockwise.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.stockwise.entity.Warehouse;

public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {

    boolean existsByNameIgnoreCaseAndActiveTrue(String name);

    boolean existsByNameIgnoreCaseAndIdNotAndActiveTrue(
            String name, Long id);

    List<Warehouse> findAllByActiveTrueOrderByNameAsc();

    @Query("""
        SELECT w FROM Warehouse w
        WHERE w.active = true
        AND (
            LOWER(w.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(COALESCE(w.location, '')) LIKE
               LOWER(CONCAT('%', :keyword, '%'))
        )
        ORDER BY w.name ASC
        """)
    List<Warehouse> searchActiveWarehouses(
            @Param("keyword") String keyword);
}
