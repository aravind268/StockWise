package com.stockwise.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.*;
import com.stockwise.entity.*;
import com.stockwise.exception.*;
import com.stockwise.repository.*;

@Service
@Transactional
public class PurchaseOrderService {

    private final PurchaseOrderRepository orderRepository;
    private final PurchaseOrderItemRepository itemRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public PurchaseOrderService(
            PurchaseOrderRepository orderRepository,
            PurchaseOrderItemRepository itemRepository,
            SupplierRepository supplierRepository,
            ProductRepository productRepository,
            UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.itemRepository = itemRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    public PurchaseOrderResponse create(PurchaseOrderRequest request) {
        validateDates(request.orderDate(), request.expectedDate());

        Supplier supplier = findActiveSupplier(request.supplierId());
        User creator = findActiveUser(request.createdBy());

        PurchaseOrder order = new PurchaseOrder();
        order.setSupplier(supplier);
        order.setCreatedBy(creator);
        order.setOrderDate(request.orderDate());
        order.setExpectedDate(request.expectedDate());
        order.setNotes(request.notes());
        order.setStatus("PENDING");

        order = orderRepository.save(order);

        BigDecimal total = createItems(order, request.items());
        order.setTotalAmount(total);

        orderRepository.save(order);
        return toResponse(order);
    }

    public PurchaseOrderResponse update(Long id, PurchaseOrderRequest request) {
        PurchaseOrder order = findOrder(id);

        if (!"PENDING".equals(order.getStatus())) {
            throw new IllegalArgumentException(
                "Only PENDING purchase orders can be edited");
        }

        validateDates(request.orderDate(), request.expectedDate());

        order.setSupplier(findActiveSupplier(request.supplierId()));
        order.setOrderDate(request.orderDate());
        order.setExpectedDate(request.expectedDate());
        order.setNotes(request.notes());

        // Preserve original creator rather than replacing audit history.
        itemRepository.deleteAll(
            itemRepository.findByPurchaseOrder_IdOrderByIdAsc(id));

        BigDecimal total = createItems(order, request.items());
        order.setTotalAmount(total);

        return toResponse(orderRepository.save(order));
    }

    public PurchaseOrderResponse approve(Long id, Long approvedById) {
        PurchaseOrder order = findOrder(id);

        if (!"PENDING".equals(order.getStatus())) {
            throw new IllegalArgumentException(
                "Only PENDING purchase orders can be approved");
        }

        User approver = findActiveUser(approvedById);
        String role = approver.getRole().getName();

        if (!"ADMIN".equalsIgnoreCase(role)
                && !"INVENTORY_MANAGER".equalsIgnoreCase(role)) {
            throw new IllegalArgumentException(
                "Only Admin or Inventory Manager can approve purchase orders");
        }

        order.setApprovedBy(approver);
        order.setStatus("APPROVED");

        return toResponse(orderRepository.save(order));
    }

    public PurchaseOrderResponse cancel(Long id) {
        PurchaseOrder order = findOrder(id);

        if (!"PENDING".equals(order.getStatus())
                && !"APPROVED".equals(order.getStatus())) {
            throw new IllegalArgumentException(
                "Only PENDING or APPROVED purchase orders can be cancelled");
        }

        if (itemRepository.findByPurchaseOrder_IdOrderByIdAsc(id)
                .stream().anyMatch(item ->
                    item.getReceivedQuantity().compareTo(BigDecimal.ZERO) > 0)) {
            throw new IllegalArgumentException(
                "Purchase order cannot be cancelled after goods have been received");
        }

        order.setStatus("CANCELLED");
        return toResponse(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public List<PurchaseOrderResponse> getAll() {
        return orderRepository.findAllWithDetails()
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<PurchaseOrderResponse> search(String status, String keyword) {
        String normalizedStatus = status == null || status.isBlank()
                ? null : status.trim().toUpperCase();

        if (normalizedStatus != null && !List.of(
                "PENDING", "APPROVED", "PARTIALLY_RECEIVED",
                "RECEIVED", "CANCELLED").contains(normalizedStatus)) {
            throw new IllegalArgumentException("Invalid purchase order status");
        }

        String normalizedKeyword = keyword == null || keyword.isBlank()
                ? null : keyword.trim();

        return orderRepository.search(normalizedStatus, normalizedKeyword)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PurchaseOrderResponse getById(Long id) {
        return toResponse(findOrder(id));
    }

    private BigDecimal createItems(
            PurchaseOrder order, List<PurchaseOrderItemRequest> requests) {

        if (requests == null || requests.isEmpty()) {
            throw new IllegalArgumentException(
                "Purchase order must contain at least one item");
        }

        List<Long> productIds = requests.stream()
            .map(PurchaseOrderItemRequest::productId)
            .toList();

        if (productIds.stream().distinct().count() != productIds.size()) {
            throw new IllegalArgumentException(
                "Duplicate products are not allowed in a purchase order");
        }

        BigDecimal total = BigDecimal.ZERO;
        List<PurchaseOrderItem> items = new ArrayList<>();

        for (PurchaseOrderItemRequest request : requests) {
            Product product = findActiveProduct(request.productId());

            BigDecimal subtotal = request.quantity()
                .multiply(request.unitCost())
                .setScale(2, java.math.RoundingMode.HALF_UP);

            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setPurchaseOrder(order);
            item.setProduct(product);
            item.setQuantity(request.quantity());
            item.setReceivedQuantity(BigDecimal.ZERO);
            item.setUnitCost(request.unitCost());
            item.setSubtotal(subtotal);

            items.add(item);
            total = total.add(subtotal);
        }

        itemRepository.saveAll(items);
        return total.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private PurchaseOrder findOrder(Long id) {
        return orderRepository.findWithDetailsById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Purchase order not found with ID: " + id));
    }

    private Supplier findActiveSupplier(Long id) {
        Supplier supplier = supplierRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Supplier not found with ID: " + id));

        if (!Boolean.TRUE.equals(supplier.getActive())) {
            throw new IllegalArgumentException(
                "Supplier is inactive and cannot be used");
        }
        return supplier;
    }

    private Product findActiveProduct(Long id) {
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Product not found with ID: " + id));

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new IllegalArgumentException(
                "Product ID " + id + " is inactive");
        }
        return product;
    }

    private User findActiveUser(Long id) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "User not found with ID: " + id));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new IllegalArgumentException("User is inactive");
        }
        return user;
    }

    private void validateDates(
            java.time.LocalDate orderDate,
            java.time.LocalDate expectedDate) {
        if (expectedDate != null && expectedDate.isBefore(orderDate)) {
            throw new IllegalArgumentException(
                "Expected delivery date cannot be before order date");
        }
    }

    private PurchaseOrderResponse toResponse(PurchaseOrder order) {
        List<PurchaseOrderItemResponse> items =
            itemRepository.findByPurchaseOrder_IdOrderByIdAsc(order.getId())
            .stream().map(item -> new PurchaseOrderItemResponse(
                item.getId(),
                item.getProduct().getId(),
                item.getProduct().getSku(),
                item.getProduct().getName(),
                item.getQuantity(),
                item.getReceivedQuantity(),
                item.getUnitCost(),
                item.getSubtotal()
            )).toList();

        return new PurchaseOrderResponse(
            order.getId(),
            order.getSupplier().getId(),
            order.getSupplier().getName(),
            order.getCreatedBy().getId(),
            order.getCreatedBy().getName(),
            order.getApprovedBy() == null ? null : order.getApprovedBy().getId(),
            order.getApprovedBy() == null ? null : order.getApprovedBy().getName(),
            order.getOrderDate(),
            order.getExpectedDate(),
            order.getStatus(),
            order.getTotalAmount(),
            order.getNotes(),
            order.getCreatedAt(),
            order.getUpdatedAt(),
            items
        );
    }
}