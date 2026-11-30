package com.stockwise.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.CategoryRequest;
import com.stockwise.dto.CategoryResponse;
import com.stockwise.entity.Category;
import com.stockwise.exception.CategoryInUseException;
import com.stockwise.exception.DuplicateResourceException;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.CategoryRepository;
import com.stockwise.repository.ProductRepository;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryService(
            CategoryRepository categoryRepository,
            ProductRepository productRepository) {

        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {

        String name = normalizeName(request.name());

        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException(
                "Category already exists: " + name
            );
        }

        Category category = new Category();
        category.setName(name);
        category.setDescription(request.description());

        Category savedCategory = categoryRepository.save(category);

        return mapToResponse(savedCategory);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {

        return categoryRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> searchCategories(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllCategories();
        }

        return categoryRepository
                .findByNameContainingIgnoreCaseOrderByNameAsc(keyword.trim())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(Long id) {

        Category category = findCategory(id);

        return mapToResponse(category);
    }

    @Transactional
    public CategoryResponse updateCategory(
            Long id, CategoryRequest request) {

        Category category = findCategory(id);

        String name = normalizeName(request.name());

        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException(
                "Category already exists: " + name
            );
        }

        category.setName(name);
        category.setDescription(request.description());

        Category updatedCategory = categoryRepository.save(category);

        return mapToResponse(updatedCategory);
    }

    @Transactional
    public void deleteCategory(Long id) {

        Category category = findCategory(id);

        if (productRepository.existsByCategory_Id(id)) {
            throw new CategoryInUseException(
                "Cannot delete category because products are associated with it"
            );
        }

        categoryRepository.delete(category);
    }

    private Category findCategory(Long id) {

        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Category not found with ID: " + id
                ));
    }

    private String normalizeName(String name) {
        return name.trim();
    }

    private CategoryResponse mapToResponse(Category category) {

        return new CategoryResponse(
            category.getId(),
            category.getName(),
            category.getDescription()
        );
    }
}
