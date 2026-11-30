package com.stockwise.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.InventoryRequest;
import com.stockwise.dto.InventoryResponse;
import com.stockwise.entity.Inventory;
import com.stockwise.entity.Product;
import com.stockwise.entity.Warehouse;
import com.stockwise.exception.DuplicateResourceException;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.InventoryRepository;
import com.stockwise.repository.ProductRepository;
import com.stockwise.repository.WarehouseRepository;

@Service
@Transactional
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;

    public InventoryService(
            InventoryRepository inventoryRepository,
            ProductRepository productRepository,
            WarehouseRepository warehouseRepository) {
        this.inventoryRepository = inventoryRepository;
        this.productRepository = productRepository;
        this.warehouseRepository = warehouseRepository;
    }

    public InventoryResponse createInventory(InventoryRequest request) {

        Product product = findActiveProduct(request.productId());
        Warehouse warehouse = findActiveWarehouse(request.warehouseId());

        if (inventoryRepository.existsByProduct_IdAndWarehouse_Id(
                request.productId(), request.warehouseId())) {
            throw new DuplicateResourceException(
                "Inventory already exists for this product and warehouse"
            );
        }

        Inventory inventory = new Inventory();
        inventory.setProduct(product);
        inventory.setWarehouse(warehouse);
        inventory.setQuantity(request.quantity());

        return toResponse(inventoryRepository.save(inventory));
    }

    @Transactional(readOnly = true)
    public List<InventoryResponse> getAllInventory() {
        return inventoryRepository.findAllWithDetails()
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<InventoryResponse> searchInventory(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllInventory();
        }

        return inventoryRepository.searchWithDetails(keyword.trim())
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public InventoryResponse getInventoryById(Long id) {
        return toResponse(findInventory(id));
    }

    public InventoryResponse updateInventory(Long id, InventoryRequest request) {

        Inventory inventory = findInventory(id);

        Product product = findActiveProduct(request.productId());
        Warehouse warehouse = findActiveWarehouse(request.warehouseId());

        if (inventoryRepository.existsByProduct_IdAndWarehouse_IdAndIdNot(
                request.productId(), request.warehouseId(), id)) {
            throw new DuplicateResourceException(
                "Inventory already exists for this product and warehouse"
            );
        }

        inventory.setProduct(product);
        inventory.setWarehouse(warehouse);
        inventory.setQuantity(request.quantity());

        return toResponse(inventoryRepository.save(inventory));
    }

    public void deleteInventory(Long id) {
        Inventory inventory = findInventory(id);
        inventoryRepository.delete(inventory);
    }

    private Inventory findInventory(Long id) {
        return inventoryRepository.findWithDetailsById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException(
                    "Inventory not found with ID: " + id
                )
            );
    }

    private Product findActiveProduct(Long id) {
        Product product = productRepository.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException(
                    "Product not found with ID: " + id
                )
            );

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new ResourceNotFoundException(
                "Active product not found with ID: " + id
            );
        }

        return product;
    }

    private Warehouse findActiveWarehouse(Long id) {
        Warehouse warehouse = warehouseRepository.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException(
                    "Warehouse not found with ID: " + id
                )
            );

        if (!Boolean.TRUE.equals(warehouse.getActive())) {
            throw new ResourceNotFoundException(
                "Active warehouse not found with ID: " + id
            );
        }

        return warehouse;
    }

    private InventoryResponse toResponse(Inventory inventory) {
        return new InventoryResponse(
            inventory.getId(),
            inventory.getProduct().getId(),
            inventory.getProduct().getSku(),
            inventory.getProduct().getName(),
            inventory.getWarehouse().getId(),
            inventory.getWarehouse().getName(),
            inventory.getQuantity(),
            inventory.getUpdatedAt()
        );
    }
}