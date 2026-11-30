package com.stockwise.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import com.stockwise.entity.SalesOrder;

public interface SalesOrderRepository extends JpaRepository<SalesOrder, Long> {

    @Query("""
        SELECT DISTINCT s
        FROM SalesOrder s
        JOIN FETCH s.customer c
        JOIN FETCH s.warehouse w
        JOIN FETCH s.createdBy u
        ORDER BY s.id DESC
        """)
    List<SalesOrder> findAllWithDetails();

    @Query("""
        SELECT s
        FROM SalesOrder s
        JOIN FETCH s.customer
        JOIN FETCH s.warehouse
        JOIN FETCH s.createdBy
        WHERE s.id = :id
        """)
    Optional<SalesOrder> findWithDetailsById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM SalesOrder s WHERE s.id = :id")
    Optional<SalesOrder> findByIdForUpdate(@Param("id") Long id);

    @Query("""
        SELECT DISTINCT s
        FROM SalesOrder s
        JOIN FETCH s.customer c
        JOIN FETCH s.warehouse w
        JOIN FETCH s.createdBy u
        WHERE (:status IS NULL OR UPPER(s.status) = :status)
        AND (
            :keyword IS NULL
            OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(w.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(s.notes) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        ORDER BY s.id DESC
        """)
    List<SalesOrder> search(
        @Param("status") String status,
        @Param("keyword") String keyword
    );
}