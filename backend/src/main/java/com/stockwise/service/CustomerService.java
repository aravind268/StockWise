package com.stockwise.service;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.CustomerRequest;
import com.stockwise.dto.CustomerResponse;
import com.stockwise.entity.Customer;
import com.stockwise.exception.DuplicateResourceException;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.CustomerRepository;

@Service
public class CustomerService {

    private final CustomerRepository repository;

    public CustomerService(CustomerRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public CustomerResponse create(CustomerRequest request) {

        String email = normalizeEmail(request.email());

        if (email != null && repository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException(
                "Customer email already exists: " + email
            );
        }

        Customer record = new Customer();
        updateFields(record, request, email);
        record.setActive(true);

        return mapToResponse(repository.save(record));
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getAll() {

        return repository.findAllByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse getById(Long id) {

        return mapToResponse(findActive(id));
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> search(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAll();
        }

        return repository.searchActiveRecords(keyword.trim())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest request) {

        Customer record = findActive(id);
        String email = normalizeEmail(request.email());

        if (email != null &&
                repository.existsByEmailIgnoreCaseAndIdNot(email, id)) {

            throw new DuplicateResourceException(
                "Customer email already exists: " + email
            );
        }

        updateFields(record, request, email);

        return mapToResponse(repository.save(record));
    }

    @Transactional
    public void deactivate(Long id) {

        Customer record = findActive(id);
        record.setActive(false);
        repository.save(record);
    }

    private Customer findActive(Long id) {

        Customer record = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Customer not found with ID: " + id
                ));

        if (!Boolean.TRUE.equals(record.getActive())) {
            throw new ResourceNotFoundException(
                "Active customer not found with ID: " + id
            );
        }

        return record;
    }

    private void updateFields(
            Customer record,
            CustomerRequest request,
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

    private CustomerResponse mapToResponse(Customer record) {

        return new CustomerResponse(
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