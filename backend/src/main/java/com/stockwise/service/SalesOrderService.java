package com.stockwise.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.*;
import com.stockwise.entity.*;
import com.stockwise.exception.*;
import com.stockwise.repository.*;

@Service
@Transactional
public class SalesOrderService {

    private final SalesOrderRepository orderRepository;
    private final SalesOrderItemRepository itemRepository;
    private final CustomerRepository customerRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository movementRepository;

    public SalesOrderService(
            SalesOrderRepository orderRepository,
            SalesOrderItemRepository itemRepository,
            CustomerRepository customerRepository,
            WarehouseRepository warehouseRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            InventoryRepository inventoryRepository,
            StockMovementRepository movementRepository) {

        this.orderRepository = orderRepository;
        this.itemRepository = itemRepository;
        this.customerRepository = customerRepository;
        this.warehouseRepository = warehouseRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.inventoryRepository = inventoryRepository;
        this.movementRepository = movementRepository;
    }

    public SalesOrderResponse create(SalesOrderRequest request) {
        Customer customer = findActiveCustomer(request.customerId());
        Warehouse warehouse = findActiveWarehouse(request.warehouseId());
        User creator = findActiveUser(request.createdBy());

        SalesOrder order = new SalesOrder();
        order.setCustomer(customer);
        order.setWarehouse(warehouse);
        order.setCreatedBy(creator);
        order.setNotes(request.notes());
        order.setStatus("PENDING");

        order = orderRepository.save(order);

        BigDecimal total = createItems(order, request.items());
        order.setTotalAmount(total);

        return toResponse(orderRepository.save(order));
    }

    public SalesOrderResponse update(Long id, SalesOrderRequest request) {
        SalesOrder order = findOrderForUpdate(id);

        if (!"PENDING".equals(order.getStatus())) {
            throw new IllegalArgumentException(
                "Only PENDING sales orders can be edited");
        }

        if (!order.getCreatedBy().getId().equals(request.createdBy())) {
            throw new IllegalArgumentException(
                "The original order creator cannot be changed");
        }

        order.setCustomer(findActiveCustomer(request.customerId()));
        order.setWarehouse(findActiveWarehouse(request.warehouseId()));
        order.setNotes(request.notes());

        itemRepository.deleteAll(
            itemRepository.findBySalesOrder_IdOrderByIdAsc(id));

        BigDecimal total = createItems(order, request.items());
        order.setTotalAmount(total);

        return toResponse(orderRepository.save(order));
    }

    public SalesOrderResponse confirm(Long id, Long confirmedById) {
        SalesOrder order = findOrderForUpdate(id);

        if (!"PENDING".equals(order.getStatus())) {
            throw new IllegalArgumentException(
                "Only PENDING sales orders can be confirmed");
        }

        User confirmer = findActiveUser(confirmedById);
        validateOrderOperator(confirmer);

        List<SalesOrderItem> items =
            itemRepository.findBySalesOrder_IdOrderByIdAsc(id);

        // Lock inventory rows in a consistent order to reduce deadlocks.
        List<SalesOrderItem> orderedItems = items.stream()
            .sorted(Comparator.comparing(item -> item.getProduct().getId()))
            .toList();

        List<Inventory> lockedInventory = new ArrayList<>();

        for (SalesOrderItem item : orderedItems) {
            Inventory inventory = inventoryRepository
                .findByProduct_IdAndWarehouse_IdForUpdate(
                    item.getProduct().getId(),
                    order.getWarehouse().getId())
                .orElseThrow(() -> new InsufficientStockException(
                    "No inventory record exists for product "
                    + item.getProduct().getName()
                    + " at warehouse " + order.getWarehouse().getName()));

            if (inventory.getQuantity().compareTo(item.getQuantity()) < 0) {
                throw new InsufficientStockException(
                    "Insufficient stock for product "
                    + item.getProduct().getName()
                    + ". Available: " + inventory.getQuantity()
                    + ", requested: " + item.getQuantity());
            }

            lockedInventory.add(inventory);
        }

        for (int i = 0; i < orderedItems.size(); i++) {
            SalesOrderItem item = orderedItems.get(i);
            Inventory inventory = lockedInventory.get(i);

            inventory.setQuantity(
                inventory.getQuantity().subtract(item.getQuantity()));
            inventoryRepository.save(inventory);

            StockMovement movement = new StockMovement();
            movement.setProduct(item.getProduct());
            movement.setWarehouse(order.getWarehouse());
            movement.setMovementType("OUT");
            movement.setQuantity(item.getQuantity());
            movement.setReferenceType("SALES_ORDER");
            movement.setReferenceId(order.getId());
            movement.setNotes("Stock deducted for sales order #" + order.getId());
            movement.setCreatedBy(confirmer);

            movementRepository.save(movement);
        }

        order.setStatus("CONFIRMED");
        return toResponse(orderRepository.save(order));
    }

    public SalesOrderResponse cancel(Long id, Long cancelledById) {
        SalesOrder order = findOrderForUpdate(id);

        if (!"PENDING".equals(order.getStatus())
                && !"CONFIRMED".equals(order.getStatus())) {
            throw new IllegalArgumentException(
                "Only PENDING or CONFIRMED sales orders can be cancelled");
        }

        User canceller = findActiveUser(cancelledById);
        validateOrderOperator(canceller);

        if ("CONFIRMED".equals(order.getStatus())) {
            List<SalesOrderItem> items =
                itemRepository.findBySalesOrder_IdOrderByIdAsc(id);

            List<SalesOrderItem> orderedItems = items.stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .toList();

            List<Inventory> lockedInventory = new ArrayList<>();

            for (SalesOrderItem item : orderedItems) {
                Inventory inventory = inventoryRepository
                    .findByProduct_IdAndWarehouse_IdForUpdate(
                        item.getProduct().getId(),
                        order.getWarehouse().getId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                        "Inventory record not found for product "
                        + item.getProduct().getId()
                        + " at warehouse " + order.getWarehouse().getId()));

                lockedInventory.add(inventory);
            }

            for (int i = 0; i < orderedItems.size(); i++) {
                SalesOrderItem item = orderedItems.get(i);
                Inventory inventory = lockedInventory.get(i);

                inventory.setQuantity(
                    inventory.getQuantity().add(item.getQuantity()));
                inventoryRepository.save(inventory);

                StockMovement movement = new StockMovement();
                movement.setProduct(item.getProduct());
                movement.setWarehouse(order.getWarehouse());
                movement.setMovementType("IN");
                movement.setQuantity(item.getQuantity());
                movement.setReferenceType("SALES_ORDER");
                movement.setReferenceId(order.getId());
                movement.setNotes(
                    "Stock restored after cancellation of sales order #"
                    + order.getId());
                movement.setCreatedBy(canceller);

                movementRepository.save(movement);
            }
        }

        order.setStatus("CANCELLED");
        return toResponse(orderRepository.save(order));
    }

    @Transactional(readOnly = true)
    public List<SalesOrderResponse> getAll() {
        return orderRepository.findAllWithDetails()
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<SalesOrderResponse> search(String status, String keyword) {
        String normalizedStatus = status == null || status.isBlank()
            ? null : status.trim().toUpperCase();

        if (normalizedStatus != null && !List.of(
                "PENDING", "CONFIRMED", "CANCELLED")
                .contains(normalizedStatus)) {
            throw new IllegalArgumentException(
                "Invalid sales order status. Allowed: PENDING, CONFIRMED, CANCELLED");
        }

        String normalizedKeyword = keyword == null || keyword.isBlank()
            ? null : keyword.trim();

        return orderRepository.search(normalizedStatus, normalizedKeyword)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public SalesOrderResponse getById(Long id) {
        return toResponse(findOrder(id));
    }

    private BigDecimal createItems(
            SalesOrder order,
            List<SalesOrderItemRequest> requests) {

        if (requests == null || requests.isEmpty()) {
            throw new IllegalArgumentException(
                "Sales order must contain at least one item");
        }

        List<Long> productIds = requests.stream()
            .map(SalesOrderItemRequest::productId)
            .toList();

        if (productIds.stream().distinct().count() != productIds.size()) {
            throw new IllegalArgumentException(
                "Duplicate products are not allowed in a sales order");
        }

        BigDecimal total = BigDecimal.ZERO;
        List<SalesOrderItem> items = new ArrayList<>();

        for (SalesOrderItemRequest request : requests) {
            Product product = findActiveProduct(request.productId());

            if (product.getUnitPrice() == null
                    || product.getUnitPrice().compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException(
                    "Product has an invalid selling price: " + product.getName());
            }

            BigDecimal unitPrice = product.getUnitPrice()
                .setScale(2, RoundingMode.HALF_UP);

            BigDecimal subtotal = request.quantity()
                .multiply(unitPrice)
                .setScale(2, RoundingMode.HALF_UP);

            SalesOrderItem item = new SalesOrderItem();
            item.setSalesOrder(order);
            item.setProduct(product);
            item.setQuantity(request.quantity());
            item.setUnitPrice(unitPrice);
            item.setSubtotal(subtotal);

            items.add(item);
            total = total.add(subtotal);
        }

        itemRepository.saveAll(items);
        return total.setScale(2, RoundingMode.HALF_UP);
    }

    private SalesOrder findOrder(Long id) {
        return orderRepository.findWithDetailsById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Sales order not found with ID: " + id));
    }

    private SalesOrder findOrderForUpdate(Long id) {
        orderRepository.findByIdForUpdate(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Sales order not found with ID: " + id));

        return findOrder(id);
    }

    private Customer findActiveCustomer(Long id) {
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Customer not found with ID: " + id));

        if (!Boolean.TRUE.equals(customer.getActive())) {
            throw new IllegalArgumentException(
                "Customer is inactive and cannot be used");
        }
        return customer;
    }

    private Warehouse findActiveWarehouse(Long id) {
        Warehouse warehouse = warehouseRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Warehouse not found with ID: " + id));

        if (!Boolean.TRUE.equals(warehouse.getActive())) {
            throw new IllegalArgumentException(
                "Warehouse is inactive and cannot be used");
        }
        return warehouse;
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

    private void validateOrderOperator(User user) {
        String role = user.getRole().getName();

        if (!"ADMIN".equalsIgnoreCase(role)
                && !"INVENTORY_MANAGER".equalsIgnoreCase(role)
                && !"SALES_OFFICER".equalsIgnoreCase(role)) {
            throw new IllegalArgumentException(
                "Only Admin, Inventory Manager or Sales Officer can process sales orders");
        }
    }

    private SalesOrderResponse toResponse(SalesOrder order) {
        List<SalesOrderItemResponse> items =
            itemRepository.findBySalesOrder_IdOrderByIdAsc(order.getId())
            .stream().map(item -> new SalesOrderItemResponse(
                item.getId(),
                item.getProduct().getId(),
                item.getProduct().getSku(),
                item.getProduct().getName(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getSubtotal()
            )).toList();

        return new SalesOrderResponse(
            order.getId(),
            order.getCustomer().getId(),
            order.getCustomer().getName(),
            order.getWarehouse().getId(),
            order.getWarehouse().getName(),
            order.getCreatedBy().getId(),
            order.getCreatedBy().getName(),
            order.getOrderDate(),
            order.getStatus(),
            order.getTotalAmount(),
            order.getNotes(),
            order.getCreatedAt(),
            order.getUpdatedAt(),
            items
        );
    }
}