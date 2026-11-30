package com.stockwise.service;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.*;
import com.stockwise.entity.*;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.*;

@Service
@Transactional
public class GoodsReceiptService {

    private final PurchaseOrderRepository orderRepository;
    private final PurchaseOrderItemRepository orderItemRepository;
    private final GoodsReceiptRepository receiptRepository;
    private final GoodsReceiptItemRepository receiptItemRepository;
    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository movementRepository;
    private final WarehouseRepository warehouseRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public GoodsReceiptService(
            PurchaseOrderRepository orderRepository,
            PurchaseOrderItemRepository orderItemRepository,
            GoodsReceiptRepository receiptRepository,
            GoodsReceiptItemRepository receiptItemRepository,
            InventoryRepository inventoryRepository,
            StockMovementRepository movementRepository,
            WarehouseRepository warehouseRepository,
            UserRepository userRepository,
            ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.receiptRepository = receiptRepository;
        this.receiptItemRepository = receiptItemRepository;
        this.inventoryRepository = inventoryRepository;
        this.movementRepository = movementRepository;
        this.warehouseRepository = warehouseRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    public GoodsReceiptResponse receive(Long orderId, GoodsReceiptRequest request) {

        PurchaseOrder order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Purchase order not found with ID: " + orderId));

        if (!"APPROVED".equals(order.getStatus())
                && !"PARTIALLY_RECEIVED".equals(order.getStatus())) {
            throw new IllegalArgumentException(
                "Goods can only be received against APPROVED or PARTIALLY_RECEIVED orders");
        }

        Warehouse warehouse = warehouseRepository.findById(request.warehouseId())
            .orElseThrow(() -> new ResourceNotFoundException(
                "Warehouse not found with ID: " + request.warehouseId()));

        if (!Boolean.TRUE.equals(warehouse.getActive())) {
            throw new IllegalArgumentException("Warehouse is inactive");
        }

        User receiver = userRepository.findById(request.receivedBy())
            .orElseThrow(() -> new ResourceNotFoundException(
                "User not found with ID: " + request.receivedBy()));

        if (!Boolean.TRUE.equals(receiver.getActive())) {
            throw new IllegalArgumentException("Receiving user is inactive");
        }

        String role = receiver.getRole().getName();
        if (!"ADMIN".equalsIgnoreCase(role)
                && !"INVENTORY_MANAGER".equalsIgnoreCase(role)) {
            throw new IllegalArgumentException(
                "Only Admin or Inventory Manager can receive goods");
        }

        Set<Long> requestedItemIds = new HashSet<>();
        for (GoodsReceiptItemRequest itemRequest : request.items()) {
            if (!requestedItemIds.add(itemRequest.purchaseOrderItemId())) {
                throw new IllegalArgumentException(
                    "Duplicate purchase order items are not allowed in one receipt");
            }
        }

        GoodsReceipt receipt = new GoodsReceipt();
        receipt.setPurchaseOrder(order);
        receipt.setWarehouse(warehouse);
        receipt.setReceivedBy(receiver);
        receipt.setNotes(request.notes());
        receipt = receiptRepository.saveAndFlush(receipt);

        for (GoodsReceiptItemRequest itemRequest : request.items()) {

            PurchaseOrderItem orderItem =
                orderItemRepository.findByIdForUpdate(
                    itemRequest.purchaseOrderItemId())
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Purchase order item not found with ID: "
                    + itemRequest.purchaseOrderItemId()));

            if (!orderItem.getPurchaseOrder().getId().equals(orderId)) {
                throw new IllegalArgumentException(
                    "Purchase order item does not belong to this purchase order");
            }

            BigDecimal remaining = orderItem.getQuantity()
                .subtract(orderItem.getReceivedQuantity());

            if (itemRequest.quantityReceived().compareTo(remaining) > 0) {
                throw new IllegalArgumentException(
                    "Received quantity exceeds remaining quantity for product "
                    + orderItem.getProduct().getName()
                    + ". Remaining: " + remaining);
            }

            Product product = productRepository.findById(
                    orderItem.getProduct().getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Product not found"));

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new IllegalArgumentException(
                    "Inactive product cannot be received: " + product.getName());
            }

            orderItem.setReceivedQuantity(
                orderItem.getReceivedQuantity().add(
                    itemRequest.quantityReceived()));

            orderItemRepository.save(orderItem);

            GoodsReceiptItem receiptItem = new GoodsReceiptItem();
            receiptItem.setGoodsReceipt(receipt);
            receiptItem.setPurchaseOrderItem(orderItem);
            receiptItem.setProduct(product);
            receiptItem.setQuantityReceived(itemRequest.quantityReceived());
            receiptItemRepository.save(receiptItem);

            Inventory inventory = inventoryRepository
                .findByProduct_IdAndWarehouse_IdForUpdate(
                    product.getId(), warehouse.getId())
                .orElseGet(() -> {
                    Inventory newInventory = new Inventory();
                    newInventory.setProduct(product);
                    newInventory.setWarehouse(warehouse);
                    newInventory.setQuantity(BigDecimal.ZERO);
                    return newInventory;
                });

            inventory.setQuantity(
                inventory.getQuantity().add(itemRequest.quantityReceived()));

            inventoryRepository.save(inventory);

            StockMovement movement = new StockMovement();
            movement.setProduct(product);
            movement.setWarehouse(warehouse);
            movement.setMovementType("IN");
            movement.setQuantity(itemRequest.quantityReceived());
            movement.setReferenceType("GOODS_RECEIPT");
            movement.setReferenceId(receipt.getId());
            movement.setNotes(request.notes());
            movement.setCreatedBy(receiver);

            movementRepository.save(movement);
        }

        List<PurchaseOrderItem> allItems =
            orderItemRepository.findByPurchaseOrder_IdOrderByIdAsc(orderId);

        boolean fullyReceived = allItems.stream().allMatch(item ->
            item.getReceivedQuantity().compareTo(item.getQuantity()) >= 0);

        order.setStatus(fullyReceived ? "RECEIVED" : "PARTIALLY_RECEIVED");
        orderRepository.save(order);

        return toResponse(receipt);
    }

    @Transactional(readOnly = true)
    public List<GoodsReceiptResponse> getByPurchaseOrder(Long orderId) {

        if (!orderRepository.existsById(orderId)) {
            throw new ResourceNotFoundException(
                "Purchase order not found with ID: " + orderId);
        }

        return receiptRepository
            .findByPurchaseOrder_IdOrderByReceiptDateDesc(orderId)
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public GoodsReceiptResponse getById(Long id) {
        GoodsReceipt receipt = receiptRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Goods receipt not found with ID: " + id));

        return toResponse(receipt);
    }

    private GoodsReceiptResponse toResponse(GoodsReceipt receipt) {

        List<GoodsReceiptItemResponse> items =
            receiptItemRepository.findByGoodsReceipt_Id(receipt.getId())
            .stream()
            .map(item -> new GoodsReceiptItemResponse(
                item.getId(),
                item.getPurchaseOrderItem().getId(),
                item.getProduct().getId(),
                item.getProduct().getSku(),
                item.getProduct().getName(),
                item.getQuantityReceived()
            ))
            .toList();

        return new GoodsReceiptResponse(
            receipt.getId(),
            receipt.getPurchaseOrder().getId(),
            receipt.getWarehouse().getId(),
            receipt.getWarehouse().getName(),
            receipt.getReceivedBy().getId(),
            receipt.getReceivedBy().getName(),
            receipt.getReceiptDate(),
            receipt.getNotes(),
            items
        );
    }
}