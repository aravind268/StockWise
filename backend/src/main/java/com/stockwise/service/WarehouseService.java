package com.stockwise.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.WarehouseRequest;
import com.stockwise.dto.WarehouseResponse;
import com.stockwise.entity.Warehouse;
import com.stockwise.exception.DuplicateResourceException;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.WarehouseRepository;

@Service
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;

    public WarehouseService(WarehouseRepository warehouseRepository) {
        this.warehouseRepository = warehouseRepository;
    }

    @Transactional
    public WarehouseResponse createWarehouse(WarehouseRequest request) {

        String name = normalizeName(request.name());

        if (warehouseRepository.existsByNameIgnoreCaseAndActiveTrue(name)) {
            throw new DuplicateResourceException(
                "Active warehouse already exists: " + name
            );
        }

        Warehouse warehouse = new Warehouse();
        warehouse.setName(name);
        warehouse.setLocation(normalizeLocation(request.location()));
        warehouse.setActive(true);

        Warehouse savedWarehouse = warehouseRepository.save(warehouse);

        return mapToResponse(savedWarehouse);
    }

    @Transactional(readOnly = true)
    public List<WarehouseResponse> getAllWarehouses() {

        return warehouseRepository.findAllByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WarehouseResponse> searchWarehouses(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllWarehouses();
        }

        return warehouseRepository.searchActiveWarehouses(keyword.trim())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public WarehouseResponse getWarehouseById(Long id) {

        return mapToResponse(findActiveWarehouse(id));
    }

    @Transactional
    public WarehouseResponse updateWarehouse(
            Long id, WarehouseRequest request) {

        Warehouse warehouse = findActiveWarehouse(id);
        String name = normalizeName(request.name());

        if (warehouseRepository
                .existsByNameIgnoreCaseAndIdNotAndActiveTrue(name, id)) {

            throw new DuplicateResourceException(
                "Active warehouse already exists: " + name
            );
        }

        warehouse.setName(name);
        warehouse.setLocation(normalizeLocation(request.location()));

        Warehouse updatedWarehouse = warehouseRepository.save(warehouse);

        return mapToResponse(updatedWarehouse);
    }

    @Transactional
    public void deactivateWarehouse(Long id) {

        Warehouse warehouse = findActiveWarehouse(id);

        warehouse.setActive(false);

        warehouseRepository.save(warehouse);
    }

    private Warehouse findActiveWarehouse(Long id) {

        Warehouse warehouse = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Warehouse not found with ID: " + id
                ));

        if (!Boolean.TRUE.equals(warehouse.getActive())) {
            throw new ResourceNotFoundException(
                "Warehouse not found with ID: " + id
            );
        }

        return warehouse;
    }

    private String normalizeName(String name) {
        return name.trim();
    }

    private String normalizeLocation(String location) {

        if (location == null || location.isBlank()) {
            return null;
        }

        return location.trim();
    }

    private WarehouseResponse mapToResponse(Warehouse warehouse) {

        return new WarehouseResponse(
            warehouse.getId(),
            warehouse.getName(),
            warehouse.getLocation(),
            warehouse.getActive(),
            warehouse.getCreatedAt()
        );
    }
}
