package com.stockwise.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.*;
import com.stockwise.entity.*;
import com.stockwise.exception.*;
import com.stockwise.repository.*;

@Service
public class StockMovementService {

    private final StockMovementRepository movementRepository;
    private final InventoryRepository inventoryRepository;
    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;
    private final UserRepository userRepository;

    public StockMovementService(
            StockMovementRepository movementRepository,
            InventoryRepository inventoryRepository,
            ProductRepository productRepository,
            WarehouseRepository warehouseRepository,
            UserRepository userRepository) {
        this.movementRepository = movementRepository;
        this.inventoryRepository = inventoryRepository;
        this.productRepository = productRepository;
        this.warehouseRepository = warehouseRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public StockMovementResponse stockIn(StockMovementRequest request) {

        Product product = findActiveProduct(request.productId());
        Warehouse warehouse = findActiveWarehouse(request.warehouseId());
        User user = findActiveUser(request.createdBy());

        Inventory inventory = findInventoryForUpdate(
                request.productId(), request.warehouseId());

        inventory.setQuantity(inventory.getQuantity().add(request.quantity()));
        inventoryRepository.save(inventory);

        StockMovement movement = buildMovement(
                product, warehouse, "IN", request.quantity(),
                request.referenceType(), request.referenceId(),
                request.notes(), user);

        return toResponse(movementRepository.save(movement));
    }

    @Transactional
    public StockMovementResponse stockOut(StockMovementRequest request) {

        Product product = findActiveProduct(request.productId());
        Warehouse warehouse = findActiveWarehouse(request.warehouseId());
        User user = findActiveUser(request.createdBy());

        Inventory inventory = findInventoryForUpdate(
                request.productId(), request.warehouseId());

        if (inventory.getQuantity().compareTo(request.quantity()) < 0) {
            throw new InsufficientStockException(
                "Insufficient stock. Available: " + inventory.getQuantity()
                + ", requested: " + request.quantity());
        }

        inventory.setQuantity(inventory.getQuantity().subtract(request.quantity()));
        inventoryRepository.save(inventory);

        StockMovement movement = buildMovement(
                product, warehouse, "OUT", request.quantity(),
                request.referenceType(), request.referenceId(),
                request.notes(), user);

        return toResponse(movementRepository.save(movement));
    }

    @Transactional
    public List<StockMovementResponse> transfer(StockTransferRequest request) {

        if (request.sourceWarehouseId().equals(request.destinationWarehouseId())) {
            throw new IllegalArgumentException(
                "Source and destination warehouses must be different");
        }

        Product product = findActiveProduct(request.productId());
        Warehouse source = findActiveWarehouse(request.sourceWarehouseId());
        Warehouse destination = findActiveWarehouse(request.destinationWarehouseId());
        User user = findActiveUser(request.createdBy());

        // Lock both rows in ascending warehouse ID order to reduce deadlocks.
        Inventory first;
        Inventory second;

        if (request.sourceWarehouseId() < request.destinationWarehouseId()) {
            first = findInventoryForUpdate(
                request.productId(), request.sourceWarehouseId());
            second = findInventoryForUpdate(
                request.productId(), request.destinationWarehouseId());
        } else {
            first = findInventoryForUpdate(
                request.productId(), request.destinationWarehouseId());
            second = findInventoryForUpdate(
                request.productId(), request.sourceWarehouseId());
        }

        Inventory sourceInventory =
            request.sourceWarehouseId() < request.destinationWarehouseId()
                ? first : second;

        Inventory destinationInventory =
            request.sourceWarehouseId() < request.destinationWarehouseId()
                ? second : first;

        if (sourceInventory.getQuantity().compareTo(request.quantity()) < 0) {
            throw new InsufficientStockException(
                "Insufficient stock in source warehouse. Available: "
                + sourceInventory.getQuantity()
                + ", requested: " + request.quantity());
        }

        sourceInventory.setQuantity(
            sourceInventory.getQuantity().subtract(request.quantity()));

        destinationInventory.setQuantity(
            destinationInventory.getQuantity().add(request.quantity()));

        inventoryRepository.save(sourceInventory);
        inventoryRepository.save(destinationInventory);

        // Both movement records share a reference to the OUT movement ID.
        StockMovement outMovement = buildMovement(
            product, source, "OUT", request.quantity(),
            "TRANSFER", null, request.notes(), user);

        outMovement = movementRepository.saveAndFlush(outMovement);
        outMovement.setReferenceId(outMovement.getId());

        StockMovement inMovement = buildMovement(
            product, destination, "IN", request.quantity(),
            "TRANSFER", outMovement.getId(), request.notes(), user);

        movementRepository.save(inMovement);
        movementRepository.save(outMovement);

        return List.of(toResponse(outMovement), toResponse(inMovement));
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> getMovements(
            Long productId, Long warehouseId, String movementType) {

        String type = movementType == null || movementType.isBlank()
                ? null : movementType.trim().toUpperCase();

        if (type != null && !type.equals("IN") && !type.equals("OUT")) {
            throw new IllegalArgumentException(
                "Movement type must be IN or OUT");
        }

        return movementRepository.searchMovements(
                productId, warehouseId, type)
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public StockMovementResponse getMovementById(Long id) {
        StockMovement movement = movementRepository.findWithDetailsById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Stock movement not found with ID: " + id));
        return toResponse(movement);
    }

    private Inventory findInventoryForUpdate(Long productId, Long warehouseId) {
        return inventoryRepository.findByProduct_IdAndWarehouse_IdForUpdate(
                productId, warehouseId)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Inventory record not found for product ID " + productId
                + " and warehouse ID " + warehouseId
                + ". Create the inventory record first."));
    }

    private Product findActiveProduct(Long id) {
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Product not found with ID: " + id));

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new ResourceNotFoundException(
                "Active product not found with ID: " + id);
        }
        return product;
    }

    private Warehouse findActiveWarehouse(Long id) {
        Warehouse warehouse = warehouseRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Warehouse not found with ID: " + id));

        if (!Boolean.TRUE.equals(warehouse.getActive())) {
            throw new ResourceNotFoundException(
                "Active warehouse not found with ID: " + id);
        }
        return warehouse;
    }

    private User findActiveUser(Long id) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "User not found with ID: " + id));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new ResourceNotFoundException(
                "Active user not found with ID: " + id);
        }

        String role = user.getRole().getName();
        if (!"INVENTORY_MANAGER".equalsIgnoreCase(role)
                && !"ADMIN".equalsIgnoreCase(role)) {
            throw new IllegalArgumentException(
                "Only an Inventory Manager or Admin can record stock movements");
        }

        return user;
    }

    private StockMovement buildMovement(
            Product product, Warehouse warehouse, String type,
            BigDecimal quantity, String referenceType, Long referenceId,
            String notes, User user) {

        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setWarehouse(warehouse);
        movement.setMovementType(type);
        movement.setQuantity(quantity);
        movement.setReferenceType(referenceType);
        movement.setReferenceId(referenceId);
        movement.setNotes(notes);
        movement.setCreatedBy(user);
        return movement;
    }

    private StockMovementResponse toResponse(StockMovement movement) {
        return new StockMovementResponse(
            movement.getId(),
            movement.getProduct().getId(),
            movement.getProduct().getSku(),
            movement.getProduct().getName(),
            movement.getWarehouse().getId(),
            movement.getWarehouse().getName(),
            movement.getMovementType(),
            movement.getQuantity(),
            movement.getReferenceType(),
            movement.getReferenceId(),
            movement.getNotes(),
            movement.getCreatedBy().getId(),
            movement.getCreatedBy().getName(),
            movement.getCreatedAt()
        );
    }
}