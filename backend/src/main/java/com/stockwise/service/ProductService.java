
package com.stockwise.service;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.stockwise.dto.ProductRequest;
import com.stockwise.dto.ProductResponse;
import com.stockwise.entity.Category;
import com.stockwise.entity.Product;
import com.stockwise.exception.DuplicateResourceException;
import com.stockwise.exception.ResourceNotFoundException;
import com.stockwise.repository.CategoryRepository;
import com.stockwise.repository.ProductRepository;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository) {

        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {

        String sku = normalizeSku(request.sku());

        if (productRepository.existsBySkuIgnoreCase(sku)) {
            throw new DuplicateResourceException(
                "Product SKU already exists: " + sku
            );
        }

        Category category = findCategory(request.categoryId());

        Product product = new Product();
        product.setSku(sku);

        updateProductFields(product, request, category);

        product.setActive(true);

        Product savedProduct = productRepository.save(product);

        return mapToResponse(savedProduct);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts() {

        return productRepository.findAllByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {

        Product product = findActiveProduct(id);

        return mapToResponse(product);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> searchProducts(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllProducts();
        }

        return productRepository.searchActiveProducts(keyword.trim())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public ProductResponse updateProduct(
            Long id, ProductRequest request) {

        Product product = findActiveProduct(id);

        String sku = normalizeSku(request.sku());

        if (productRepository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
            throw new DuplicateResourceException(
                "Product SKU already exists: " + sku
            );
        }

        Category category = findCategory(request.categoryId());

        product.setSku(sku);

        updateProductFields(product, request, category);

        Product updatedProduct = productRepository.save(product);

        return mapToResponse(updatedProduct);
    }

    @Transactional
    public void deactivateProduct(Long id) {

        Product product = findActiveProduct(id);

        product.setActive(false);

        productRepository.save(product);
    }

    private Product findActiveProduct(Long id) {

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Product not found with ID: " + id
                ));

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new ResourceNotFoundException(
                "Active product not found with ID: " + id
            );
        }

        return product;
    }

    private Category findCategory(Long categoryId) {

        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                    "Category not found with ID: " + categoryId
                ));
    }

    private void updateProductFields(
            Product product,
            ProductRequest request,
            Category category) {

        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setCategory(category);
        product.setUnitPrice(request.unitPrice());
        product.setCostPrice(request.costPrice());
        product.setReorderLevel(request.reorderLevel());

        String unit = request.unit();

        product.setUnit(
            unit == null || unit.isBlank() ? "PCS" : unit.trim()
        );
    }

    private String normalizeSku(String sku) {
        return sku.trim().toUpperCase(Locale.ROOT);
    }

    private ProductResponse mapToResponse(Product product) {

        return new ProductResponse(
            product.getId(),
            product.getSku(),
            product.getName(),
            product.getDescription(),
            product.getCategory().getId(),
            product.getCategory().getName(),
            product.getUnitPrice(),
            product.getCostPrice(),
            product.getReorderLevel(),
            product.getUnit(),
            product.getActive()
        );
    }
}
