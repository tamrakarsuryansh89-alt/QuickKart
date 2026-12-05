package com.quickkart.service;

import com.quickkart.model.Order;
import com.quickkart.model.OrderItem;
import com.quickkart.model.Product;
import com.quickkart.repository.OrderRepository;
import com.quickkart.repository.ProductRepository;
import com.quickkart.service.AnalyticsService.AnalyticsSummary;
import com.quickkart.service.AnalyticsService.InventorySummary;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductRepository productRepository;

    private AnalyticsService analyticsService;

    @BeforeEach
    void setUp() {
        analyticsService = new AnalyticsService(orderRepository, productRepository);
    }

    @Test
    void getAnalyticsSummary_separatesNonCancelledOrderValueFromVerifiedPaidRevenue() {
        Order placedOrder = new Order();
        placedOrder.setId("o1");
        placedOrder.setUserId("u1");
        placedOrder.setStatus("PLACED");
        placedOrder.setTotal(250.0);
        placedOrder.setCreatedAt(Instant.parse("2026-12-01T10:00:00Z"));
        placedOrder.setItems(List.of(new OrderItem("p1", "Apples", 125.0, 2, 250.0)));

        Order deliveredOrder = new Order();
        deliveredOrder.setId("o2");
        deliveredOrder.setUserId("u2");
        deliveredOrder.setStatus("DELIVERED");
        deliveredOrder.setTotal(150.0);
        deliveredOrder.setCreatedAt(Instant.parse("2026-12-01T12:00:00Z"));
        deliveredOrder.setItems(List.of(new OrderItem("p1", "Apples", 150.0, 1, 150.0)));

        Order cancelledOrder = new Order();
        cancelledOrder.setId("o3");
        cancelledOrder.setUserId("u1");
        cancelledOrder.setStatus("CANCELLED");
        cancelledOrder.setTotal(500.0);
        cancelledOrder.setCreatedAt(Instant.parse("2026-12-01T14:00:00Z"));
        cancelledOrder.setItems(List.of(new OrderItem("p2", "Mango", 500.0, 1, 500.0)));

        when(orderRepository.findAll()).thenReturn(List.of(placedOrder, deliveredOrder, cancelledOrder));
        when(productRepository.findAll()).thenReturn(List.of());

        AnalyticsSummary summary = analyticsService.getAnalyticsSummary();

        assertEquals(3, summary.getTotalOrders());
        assertEquals(2, summary.getNonCancelledOrders());
        assertEquals(1, summary.getCancelledOrders());
        assertEquals(400.0, summary.getNonCancelledOrderValue());
        assertEquals(200.0, summary.getAverageOrderValue());
        assertEquals(0.0, summary.getVerifiedPaidRevenue());
        assertEquals(2, summary.getUniqueCustomers());

        assertNotNull(summary.getOrderValueNote());
        assertFalse(summary.getOrderValueNote().isBlank());
        assertTrue(summary.getOrderValueNote().toLowerCase().contains("not represent verified paid revenue"));

        assertNotNull(summary.getVerifiedPaidRevenueNote());
        assertFalse(summary.getVerifiedPaidRevenueNote().isBlank());
        assertTrue(summary.getVerifiedPaidRevenueNote().contains("Razorpay"));
        assertTrue(summary.getVerifiedPaidRevenueNote().contains("COD"));
    }

    @Test
    void getAnalyticsSummary_handlesLegacyProductsWithNullStockFieldsSafely() throws Exception {
        Product legacyOutOfStock = new Product("Legacy Tea", "Classic tea", 100.0, "Beverages", "tea", "10 mins");
        legacyOutOfStock.setId("legacy-1");
        forceNullField(legacyOutOfStock, "stockQuantity");
        forceNullField(legacyOutOfStock, "lowStockThreshold");

        Product legacyNullThreshold = new Product("Legacy Honey", "Raw honey", 150.0, "Pantry", "honey", "10 mins");
        legacyNullThreshold.setId("legacy-2");
        legacyNullThreshold.setStockQuantity(3);
        forceNullField(legacyNullThreshold, "lowStockThreshold");

        Product stockedProduct = new Product("Coffee", "Roasted coffee", 200.0, "Beverages", "coffee", "10 mins");
        stockedProduct.setId("prod-2");
        stockedProduct.setStockQuantity(10);
        stockedProduct.setLowStockThreshold(3);

        when(orderRepository.findAll()).thenReturn(List.of());
        when(productRepository.findAll()).thenReturn(List.of(legacyOutOfStock, legacyNullThreshold, stockedProduct));

        AnalyticsSummary summary = analyticsService.getAnalyticsSummary();
        InventorySummary inventory = summary.getInventory();

        assertEquals(3, inventory.getTotalProducts());
        assertEquals(13, inventory.getTotalStockUnits());
        assertEquals(2450.0, inventory.getTotalInventoryValue());
        assertEquals(2, inventory.getInStockCount());
        assertEquals(1, inventory.getOutOfStockCount());
        assertEquals(1, inventory.getLowStockCount());

        assertEquals(1, inventory.getOutOfStockProducts().size());
        assertEquals("legacy-1", inventory.getOutOfStockProducts().get(0).getId());
        assertEquals(0, inventory.getOutOfStockProducts().get(0).getStockQuantity());
        assertEquals(5, inventory.getOutOfStockProducts().get(0).getLowStockThreshold());

        assertEquals(1, inventory.getLowStockProducts().size());
        assertEquals("legacy-2", inventory.getLowStockProducts().get(0).getId());
        assertEquals(3, inventory.getLowStockProducts().get(0).getStockQuantity());
        assertEquals(5, inventory.getLowStockProducts().get(0).getLowStockThreshold());
    }

    private void forceNullField(Object target, String fieldName) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, null);
    }
}
