package com.quickkart.service;

import com.quickkart.model.Product;
import com.quickkart.repository.ProductRepository;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductLegacyCompatibilityTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private MongoTemplate mongoTemplate;

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductService(productRepository, mongoTemplate);
    }

    @Test
    void productGettersAndSetters_coalesceNullStockFieldsToDefaults() {
        Product product = new Product();
        assertEquals(0, product.getStockQuantity());
        assertEquals(5, product.getLowStockThreshold());

        product.setStockQuantity(null);
        product.setLowStockThreshold(null);
        assertEquals(0, product.getStockQuantity());
        assertEquals(5, product.getLowStockThreshold());

        product.setStockQuantity(14);
        product.setLowStockThreshold(3);
        assertEquals(14, product.getStockQuantity());
        assertEquals(3, product.getLowStockThreshold());
    }

    @Test
    void decreaseStock_whenFindAndModifyReturnsNull_throwsIllegalArgumentException() {
        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Product.class)
        )).thenReturn(null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> productService.decreaseStock("legacy-prod-1", 2)
        );

        assertEquals(
                "Insufficient stock or product not found: legacy-prod-1",
                exception.getMessage()
        );

        ArgumentCaptor<Query> queryCaptor = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate, times(1)).findAndModify(
                queryCaptor.capture(),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Product.class)
        );

        Document queryDoc = queryCaptor.getValue().getQueryObject();
        assertEquals("legacy-prod-1", queryDoc.get("_id"));
    }

    @Test
    void restoreStock_whenStockQuantityIsNullOrMissing_setsStockSafely() {
        Product initialized = new Product();
        initialized.setId("legacy-prod-1");
        initialized.setStockQuantity(4);

        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Product.class)
        )).thenReturn(initialized);

        productService.restoreStock("legacy-prod-1", 4);

        ArgumentCaptor<Query> queryCaptor = ArgumentCaptor.forClass(Query.class);
        ArgumentCaptor<Update> updateCaptor = ArgumentCaptor.forClass(Update.class);
        verify(mongoTemplate, times(1)).findAndModify(
                queryCaptor.capture(),
                updateCaptor.capture(),
                any(FindAndModifyOptions.class),
                eq(Product.class)
        );

        Document queryDoc = queryCaptor.getValue().getQueryObject();
        assertEquals("legacy-prod-1", queryDoc.get("_id"));
        assertEquals(null, queryDoc.get("stockQuantity"));

        Document setDoc = updateCaptor.getValue().getUpdateObject().get("$set", Document.class);
        assertEquals(4, setDoc.getInteger("stockQuantity"));
    }

    @Test
    void restoreStock_whenStockQuantityIsNumeric_incrementsStockSafely() {
        Product incremented = new Product();
        incremented.setId("prod-1");
        incremented.setStockQuantity(14);

        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Product.class)
        ))
                .thenReturn(null)
                .thenReturn(incremented);

        productService.restoreStock("prod-1", 4);

        ArgumentCaptor<Update> updateCaptor = ArgumentCaptor.forClass(Update.class);
        verify(mongoTemplate, times(2)).findAndModify(
                any(Query.class),
                updateCaptor.capture(),
                any(FindAndModifyOptions.class),
                eq(Product.class)
        );

        Document incDoc = updateCaptor.getAllValues().get(1).getUpdateObject().get("$inc", Document.class);
        assertEquals(4, incDoc.getInteger("stockQuantity"));
    }
}
