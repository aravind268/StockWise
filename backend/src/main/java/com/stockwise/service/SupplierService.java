package com.stockwise.service;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.SupplierRequest;
import com.stockwise.dto.SupplierResponse;
import com.stockwise.entity.Supplier;
import com.stockwise.exception.DuplicateResourceException;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.SupplierRepository;

@Service
public class SupplierService {

    private final SupplierRepository repository;

    public SupplierService(SupplierRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public SupplierResponse create(SupplierRequest request) {

        String email = normalizeEmail(request.email());

        if (email != null && repository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException(
                "Supplier email already exists: " + email
            );
        }

        Supplier record = new Supplier();
        updateFields(record, request, email);
        record.setActive(true);

        return mapToResponse(repository.save(record));
    }

    @Transactional(readOnly = true)
    public List<SupplierResponse> getAll() {

        return repository.findAllByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SupplierResponse getById(Long id) {

        return mapToResponse(findActive(id));
    }

    @Transactional(readOnly = true)
    public List<SupplierResponse> search(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAll();
        }

        return repository.searchActiveRecords(keyword.trim())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public SupplierResponse update(Long id, SupplierRequest request) {

        Supplier record = findActive(id);
        String email = normalizeEmail(request.email());

        if (email != null &&
                repository.existsByEmailIgnoreCaseAndIdNot(email, id)) {

            throw new DuplicateResourceException(
                "Supplier email already exists: " + email
            );
        }

        updateFields(record, request, email);

        return mapToResponse(repository.save(record));
    }

    @Transactional
    public void deactivate(Long id) {

        Supplier record = findActive(id);
        record.setActive(false);
        repository.save(record);
    }

    private Supplier findActive(Long id) {

        Supplier record = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Supplier not found with ID: " + id
                ));

        if (!Boolean.TRUE.equals(record.getActive())) {
            throw new ResourceNotFoundException(
                "Active supplier not found with ID: " + id
            );
        }

        return record;
    }

    private void updateFields(
            Supplier record,
            SupplierRequest request,
            String email) {

        record.setName(request.name().trim());
        record.setEmail(email);
        record.setPhone(normalizeOptional(request.phone()));
        record.setAddress(normalizeOptional(request.address()));
    }

    private String normalizeEmail(String email) {

        if (email == null || email.isBlank()) {
            return null;
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeOptional(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private SupplierResponse mapToResponse(Supplier record) {

        return new SupplierResponse(
            record.getId(),
            record.getName(),
            record.getEmail(),
            record.getPhone(),
            record.getAddress(),
            record.getActive(),
            record.getCreatedAt()
        );
    }
}