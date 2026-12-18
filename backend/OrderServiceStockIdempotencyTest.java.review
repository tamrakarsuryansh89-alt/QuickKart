package com.quickkart.service;

import com.quickkart.model.Order;
import com.quickkart.model.OrderItem;
import com.quickkart.model.User;
import com.quickkart.repository.OrderRepository;
import com.quickkart.repository.ProductRepository;
import com.quickkart.repository.UserRepository;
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

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceStockIdempotencyTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProductService productService;

    @Mock
    private MongoTemplate mongoTemplate;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(
                orderRepository,
                productRepository,
                userRepository,
                productService,
                mongoTemplate
        );
    }

    @Test
    void cancelOrder_atomicallyUpdatesOrderAndRestoresStockOnce() {
        User user = new User("Alice", "alice@example.com", "secret");
        user.setId("user-1");

        List<OrderItem> items = List.of(
                new OrderItem("prod-1", "Milk", 50.0, 2, 100.0),
                new OrderItem("prod-2", "Bread", 30.0, 1, 30.0)
        );

        Order existingOrder = new Order();
        existingOrder.setId("order-1");
        existingOrder.setUserId("user-1");
        existingOrder.setStatus("PLACED");
        existingOrder.setStockReserved(true);
        existingOrder.setStockRestored(false);
        existingOrder.setItems(items);

        Order cancelledOrder = new Order();
        cancelledOrder.setId("order-1");
        cancelledOrder.setUserId("user-1");
        cancelledOrder.setStatus("CANCELLED");
        cancelledOrder.setStockReserved(false);
        cancelledOrder.setStockRestored(true);
        cancelledOrder.setItems(items);

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(orderRepository.findByIdAndUserId("order-1", "user-1")).thenReturn(Optional.of(existingOrder));
        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Order.class)
        )).thenReturn(cancelledOrder);

        Order result = orderService.cancelOrder("order-1", "alice@example.com");

        assertEquals("CANCELLED", result.getStatus());
        assertFalse(result.isStockReserved());
        assertTrue(result.isStockRestored());

        ArgumentCaptor<Query> queryCaptor = ArgumentCaptor.forClass(Query.class);
        ArgumentCaptor<Update> updateCaptor = ArgumentCaptor.forClass(Update.class);
        verify(mongoTemplate, times(1)).findAndModify(
                queryCaptor.capture(),
                updateCaptor.capture(),
                any(FindAndModifyOptions.class),
                eq(Order.class)
        );

        Document queryObject = queryCaptor.getValue().getQueryObject();
        assertEquals("order-1", queryObject.get("_id"));
        assertEquals("user-1", queryObject.get("userId"));
        assertEquals(true, queryObject.get("stockReserved"));

        Document setFields = updateCaptor.getValue().getUpdateObject().get("$set", Document.class);
        assertEquals("CANCELLED", setFields.getString("status"));
        assertEquals(false, setFields.getBoolean("stockReserved"));
        assertEquals(true, setFields.getBoolean("stockRestored"));

        verify(productService, times(1)).restoreStock("prod-1", 2);
        verify(productService, times(1)).restoreStock("prod-2", 1);
        verifyNoMoreInteractions(productService);
    }

    @Test
    void updateOrderStatus_adminCancelRestoresStockOnce() {
        List<OrderItem> items = List.of(new OrderItem("prod-1", "Milk", 50.0, 3, 150.0));

        Order existingOrder = new Order();
        existingOrder.setId("order-2");
        existingOrder.setStatus("CONFIRMED");
        existingOrder.setStockReserved(true);
        existingOrder.setStockRestored(false);
        existingOrder.setItems(items);

        Order cancelledOrder = new Order();
        cancelledOrder.setId("order-2");
        cancelledOrder.setStatus("CANCELLED");
        cancelledOrder.setStockReserved(false);
        cancelledOrder.setStockRestored(true);
        cancelledOrder.setItems(items);

        when(orderRepository.findById("order-2")).thenReturn(Optional.of(existingOrder));
        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Order.class)
        )).thenReturn(cancelledOrder);

        Order result = orderService.updateOrderStatus("order-2", "CANCELLED");

        assertEquals("CANCELLED", result.getStatus());
        assertFalse(result.isStockReserved());
        assertTrue(result.isStockRestored());

        verify(productService, times(1)).restoreStock("prod-1", 3);
        verifyNoMoreInteractions(productService);
    }

    @Test
    void cancelOrder_whenFindAndModifyReturnsNull_throwsAndNeverRestoresStock() {
        User user = new User("Alice", "alice@example.com", "secret");
        user.setId("user-1");

        Order existingOrder = new Order();
        existingOrder.setId("order-3");
        existingOrder.setUserId("user-1");
        existingOrder.setStatus("PLACED");
        existingOrder.setStockReserved(true);
        existingOrder.setStockRestored(false);
        existingOrder.setItems(List.of(new OrderItem("prod-1", "Milk", 50.0, 2, 100.0)));

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(orderRepository.findByIdAndUserId("order-3", "user-1")).thenReturn(Optional.of(existingOrder));
        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Order.class)
        )).thenReturn(null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> orderService.cancelOrder("order-3", "alice@example.com")
        );

        assertEquals("Only PLACED orders can be cancelled by customers", exception.getMessage());
        verifyNoInteractions(productService);
    }

    @Test
    void updateOrderStatus_repeatedOrConcurrentAdminCancel_throwsAndNeverRestoresTwice() {
        List<OrderItem> items = List.of(new OrderItem("prod-1", "Milk", 50.0, 2, 100.0));

        Order initialOrder = new Order();
        initialOrder.setId("order-4");
        initialOrder.setStatus("PROCESSING");
        initialOrder.setStockReserved(true);
        initialOrder.setStockRestored(false);
        initialOrder.setItems(items);

        Order cancelledOrder = new Order();
        cancelledOrder.setId("order-4");
        cancelledOrder.setStatus("CANCELLED");
        cancelledOrder.setStockReserved(false);
        cancelledOrder.setStockRestored(true);
        cancelledOrder.setItems(items);

        when(orderRepository.findById("order-4"))
                .thenReturn(Optional.of(initialOrder))
                .thenReturn(Optional.of(initialOrder))
                .thenReturn(Optional.of(cancelledOrder));

        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Order.class)
        ))
                .thenReturn(cancelledOrder)
                .thenReturn(null);

        Order firstResult = orderService.updateOrderStatus("order-4", "CANCELLED");
        assertEquals("CANCELLED", firstResult.getStatus());

        IllegalArgumentException secondException = assertThrows(
                IllegalArgumentException.class,
                () -> orderService.updateOrderStatus("order-4", "CANCELLED")
        );
        assertEquals(
                "Cannot change order status from CANCELLED to CANCELLED",
                secondException.getMessage()
        );

        verify(productService, times(1)).restoreStock("prod-1", 2);
        verifyNoMoreInteractions(productService);
    }

    @Test
    void cancelOrder_legacyOrderWithoutStockReserved_transitionsWithoutRestoringStock() {
        User user = new User("Alice", "alice@example.com", "secret");
        user.setId("user-1");

        Order legacyOrder = new Order();
        legacyOrder.setId("order-legacy");
        legacyOrder.setUserId("user-1");
        legacyOrder.setStatus("PLACED");
        legacyOrder.setStockReserved(false);
        legacyOrder.setItems(List.of(new OrderItem("prod-1", "Milk", 50.0, 2, 100.0)));

        Order cancelledLegacyOrder = new Order();
        cancelledLegacyOrder.setId("order-legacy");
        cancelledLegacyOrder.setUserId("user-1");
        cancelledLegacyOrder.setStatus("CANCELLED");
        cancelledLegacyOrder.setStockReserved(false);
        cancelledLegacyOrder.setStockRestored(false);

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(orderRepository.findByIdAndUserId("order-legacy", "user-1")).thenReturn(Optional.of(legacyOrder));
        when(mongoTemplate.findAndModify(
                any(Query.class),
                any(Update.class),
                any(FindAndModifyOptions.class),
                eq(Order.class)
        )).thenReturn(cancelledLegacyOrder);

        Order result = orderService.cancelOrder("order-legacy", "alice@example.com");

        assertEquals("CANCELLED", result.getStatus());
        assertFalse(result.isStockReserved());
        assertFalse(result.isStockRestored());
        verifyNoInteractions(productService);
    }
}
