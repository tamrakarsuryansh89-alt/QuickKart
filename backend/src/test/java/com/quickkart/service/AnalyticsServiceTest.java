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
    void getAnalyticsSummary_calculatesVerifiedPaidRevenueFromConfirmedRazorpayAndAdminConfirmedCodOnly() {
        Instant verifiedTime = Instant.parse("2026-12-01T11:00:00Z");

        // 1. Confirmed Razorpay order -> INCLUDED in verifiedPaidRevenue & active metrics
        Order confirmedRazorpay = new Order();
        confirmedRazorpay.setId("o1");
        confirmedRazorpay.setUserId("u1");
        confirmedRazorpay.setStatus("PLACED");
        confirmedRazorpay.setPaymentMethod("RAZORPAY");
        confirmedRazorpay.setPaymentStatus("PAID");
        confirmedRazorpay.setRazorpayOrderId("order_rzp_1");
        confirmedRazorpay.setRazorpayPaymentId("pay_rzp_1");
        confirmedRazorpay.setPaymentVerifiedAt(verifiedTime);
        confirmedRazorpay.setTotal(300.0);
        confirmedRazorpay.setCreatedAt(Instant.parse("2026-12-01T10:00:00Z"));
        confirmedRazorpay.setItems(List.of(new OrderItem("p1", "Apples", 150.0, 2, 300.0)));

        // 2. Admin-confirmed COD order -> INCLUDED in verifiedPaidRevenue & active metrics
        Order confirmedCod = new Order();
        confirmedCod.setId("o2");
        confirmedCod.setUserId("u2");
        confirmedCod.setStatus("DELIVERED");
        confirmedCod.setPaymentMethod("COD");
        confirmedCod.setPaymentStatus("PAID");
        confirmedCod.setPaymentVerifiedAt(verifiedTime);
        confirmedCod.setTotal(200.0);
        confirmedCod.setCreatedAt(Instant.parse("2026-12-01T12:00:00Z"));
        confirmedCod.setItems(List.of(new OrderItem("p1", "Apples", 200.0, 1, 200.0)));

        // 3. Unconfirmed COD order -> EXCLUDED from verifiedPaidRevenue, INCLUDED in active order value
        Order unconfirmedCod = new Order();
        unconfirmedCod.setId("o3");
        unconfirmedCod.setUserId("u3");
        unconfirmedCod.setStatus("PLACED");
        unconfirmedCod.setPaymentMethod("COD");
        unconfirmedCod.setPaymentStatus("PENDING");
        unconfirmedCod.setTotal(100.0);
        unconfirmedCod.setCreatedAt(Instant.parse("2026-12-01T13:00:00Z"));
        unconfirmedCod.setItems(List.of(new OrderItem("p2", "Bread", 100.0, 1, 100.0)));

        // 4. Abandoned Razorpay checkout (PENDING_PAYMENT) -> EXCLUDED from verifiedPaidRevenue AND active order metrics
        Order pendingPayment = new Order();
        pendingPayment.setId("o4");
        pendingPayment.setUserId("u4");
        pendingPayment.setStatus("PENDING_PAYMENT");
        pendingPayment.setPaymentMethod("RAZORPAY");
        pendingPayment.setPaymentStatus("PENDING");
        pendingPayment.setTotal(999.0);
        pendingPayment.setCreatedAt(Instant.parse("2026-12-02T09:00:00Z"));
        pendingPayment.setItems(List.of(new OrderItem("p3", "Saffron", 999.0, 10, 999.0)));

        // 5. Tampered/incomplete Razorpay (PAID without razorpayPaymentId) -> EXCLUDED from verifiedPaidRevenue
        Order missingRazorpayPaymentId = new Order();
        missingRazorpayPaymentId.setId("o5");
        missingRazorpayPaymentId.setUserId("u5");
        missingRazorpayPaymentId.setStatus("CONFIRMED");
        missingRazorpayPaymentId.setPaymentMethod("RAZORPAY");
        missingRazorpayPaymentId.setPaymentStatus("PAID");
        missingRazorpayPaymentId.setRazorpayPaymentId("   ");
        missingRazorpayPaymentId.setPaymentVerifiedAt(verifiedTime);
        missingRazorpayPaymentId.setTotal(150.0);
        missingRazorpayPaymentId.setCreatedAt(Instant.parse("2026-12-01T14:00:00Z"));
        missingRazorpayPaymentId.setItems(List.of(new OrderItem("p2", "Bread", 150.0, 1, 150.0)));

        // 6. Tampered/incomplete Razorpay (PAID without paymentVerifiedAt) -> EXCLUDED from verifiedPaidRevenue
        Order missingVerifiedAt = new Order();
        missingVerifiedAt.setId("o6");
        missingVerifiedAt.setUserId("u6");
        missingVerifiedAt.setStatus("CONFIRMED");
        missingVerifiedAt.setPaymentMethod("RAZORPAY");
        missingVerifiedAt.setPaymentStatus("PAID");
        missingVerifiedAt.setRazorpayPaymentId("pay_rzp_unverified");
        missingVerifiedAt.setPaymentVerifiedAt(null);
        missingVerifiedAt.setTotal(150.0);
        missingVerifiedAt.setCreatedAt(Instant.parse("2026-12-01T15:00:00Z"));
        missingVerifiedAt.setItems(List.of(new OrderItem("p2", "Bread", 150.0, 1, 150.0)));

        // 7. Legacy order (paymentStatus == null, paymentMethod == null) -> EXCLUDED from verifiedPaidRevenue
        Order legacyOrder = new Order();
        legacyOrder.setId("o7");
        legacyOrder.setUserId("u7");
        legacyOrder.setStatus("DELIVERED");
        legacyOrder.setTotal(100.0);
        legacyOrder.setCreatedAt(Instant.parse("2026-12-01T16:00:00Z"));
        legacyOrder.setItems(List.of(new OrderItem("p2", "Bread", 100.0, 1, 100.0)));

        // 8. Cancelled order (even if somehow marked PAID) -> EXCLUDED from verifiedPaidRevenue AND active metrics
        Order cancelledOrder = new Order();
        cancelledOrder.setId("o8");
        cancelledOrder.setUserId("u1");
        cancelledOrder.setStatus("CANCELLED");
        cancelledOrder.setPaymentMethod("RAZORPAY");
        cancelledOrder.setPaymentStatus("PAID");
        cancelledOrder.setRazorpayPaymentId("pay_rzp_cancelled");
        cancelledOrder.setPaymentVerifiedAt(verifiedTime);
        cancelledOrder.setTotal(500.0);
        cancelledOrder.setCreatedAt(Instant.parse("2026-12-01T17:00:00Z"));
        cancelledOrder.setItems(List.of(new OrderItem("p3", "Saffron", 500.0, 5, 500.0)));

        when(orderRepository.findAll()).thenReturn(List.of(
                confirmedRazorpay,
                confirmedCod,
                unconfirmedCod,
                pendingPayment,
                missingRazorpayPaymentId,
                missingVerifiedAt,
                legacyOrder,
                cancelledOrder
        ));
        when(productRepository.findAll()).thenReturn(List.of());

        AnalyticsSummary summary = analyticsService.getAnalyticsSummary();

        // Total & active counts (PENDING_PAYMENT and CANCELLED excluded from nonCancelledOrders)
        assertEquals(8, summary.getTotalOrders());
        assertEquals(6, summary.getNonCancelledOrders());
        assertEquals(1, summary.getCancelledOrders());
        assertEquals(1L, summary.getOrdersByStatus().get("PENDING_PAYMENT"));
        assertEquals(0L, summary.getOrdersByStatus().getOrDefault("UNKNOWN", 0L));

        // Verified paid revenue: 300 (confirmed Razorpay) + 200 (admin-confirmed COD) = 500.0
        assertEquals(500.0, summary.getVerifiedPaidRevenue());

        // Active non-cancelled, non-pending-payment order value: 300 + 200 + 100 + 150 + 150 + 100 = 1000.0
        assertEquals(1000.0, summary.getNonCancelledOrderValue());
        assertEquals(166.67, summary.getAverageOrderValue());

        // Daily trends exclude PENDING_PAYMENT (2026-12-02) and CANCELLED
        assertEquals(1, summary.getDailyOrderValueTrends().size());
        assertEquals("2026-12-01", summary.getDailyOrderValueTrends().get(0).getDate());
        assertEquals(6, summary.getDailyOrderValueTrends().get(0).getOrderCount());
        assertEquals(1000.0, summary.getDailyOrderValueTrends().get(0).getOrderValue());

        // Top products exclude PENDING_PAYMENT (p3 Saffron x10) and CANCELLED (p3 Saffron x5)
        assertEquals(2, summary.getTopProducts().size());
        assertEquals("p2", summary.getTopProducts().get(0).getProductId());
        assertEquals(4, summary.getTopProducts().get(0).getUnitsOrdered());
        assertEquals("p1", summary.getTopProducts().get(1).getProductId());
        assertEquals(3, summary.getTopProducts().get(1).getUnitsOrdered());

        assertNotNull(summary.getOrderValueNote());
        assertTrue(summary.getOrderValueNote().contains("non-pending-payment"));
        assertTrue(summary.getOrderValueNote().contains("uncollected COD"));

        assertNotNull(summary.getVerifiedPaidRevenueNote());
        assertFalse(summary.getVerifiedPaidRevenueNote().isBlank());
    }

    @Test
    void getAnalyticsSummary_tracksPendingPaymentInStatusBreakdownEvenWhenZero() {
        when(orderRepository.findAll()).thenReturn(List.of());
        when(productRepository.findAll()).thenReturn(List.of());

        AnalyticsSummary summary = analyticsService.getAnalyticsSummary();

        assertTrue(summary.getOrdersByStatus().containsKey("PENDING_PAYMENT"));
        assertEquals(0L, summary.getOrdersByStatus().get("PENDING_PAYMENT"));
        assertEquals(0.0, summary.getVerifiedPaidRevenue());
        assertEquals(0.0, summary.getNonCancelledOrderValue());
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
