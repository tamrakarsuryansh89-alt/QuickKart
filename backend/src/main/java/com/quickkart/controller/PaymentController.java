
package com.quickkart.controller;

import com.quickkart.dto.OrderRequest;
import com.quickkart.model.Order;
import com.quickkart.service.OrderService;
import com.quickkart.service.RazorpayService;
import com.razorpay.RazorpayException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final OrderService orderService;
    private final RazorpayService razorpayService;

    public PaymentController(
            OrderService orderService,
            RazorpayService razorpayService) {

        this.orderService = orderService;
        this.razorpayService = razorpayService;
    }

    // Create local pending order and Razorpay order.
    @PostMapping("/create-order")
    public ResponseEntity<?> createPaymentOrder(
            @RequestBody OrderRequest request,
            Authentication authentication) {

        Order localOrder = null;

        try {
            String email = authentication.getName();

            // Backend calculates the amount and reserves stock.
            localOrder = orderService.createPendingPaymentOrder(
                    request,
                    email
            );

            // Create Razorpay order using backend-calculated total.
            com.razorpay.Order razorpayOrder =
                    razorpayService.createRazorpayOrder(
                            localOrder.getId(),
                            localOrder.getTotal()
                    );

           Object razorpayOrderIdValue = razorpayOrder.get("id");
String razorpayOrderId = razorpayOrderIdValue.toString();

            // Associate Razorpay order with the local order.
            orderService.setRazorpayOrderId(
                    localOrder.getId(),
                    email,
                    razorpayOrderId
            );

            long amountInPaise = BigDecimal.valueOf(localOrder.getTotal())
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(0, RoundingMode.HALF_UP)
                    .longValueExact();

            Map<String, Object> response = Map.of(
                    "keyId", razorpayService.getKeyId(),
                    "razorpayOrderId", razorpayOrderId,
                    "localOrderId", localOrder.getId(),
                    "amount", amountInPaise,
                    "currency", "INR"
            );

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(response);

        } catch (RazorpayException exception) {

            // If Razorpay order creation fails, release reserved stock.
            if (localOrder != null) {
                try {
                    orderService.cancelPendingPaymentOrder(
                            localOrder.getId(),
                            authentication.getName()
                    );
                } catch (RuntimeException rollbackException) {
                    exception.addSuppressed(rollbackException);
                    System.err.println(
                            "WARNING: Could not cancel pending order "
                                    + localOrder.getId()
                    );
                }
            }

            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of(
                            "message",
                            "Unable to create Razorpay payment order"
                    ));

        } catch (RuntimeException exception) {

            // Handle failures after local order creation as well.
            if (localOrder != null) {
                try {
                    orderService.cancelPendingPaymentOrder(
                            localOrder.getId(),
                            authentication.getName()
                    );
                } catch (RuntimeException rollbackException) {
                    exception.addSuppressed(rollbackException);
                    System.err.println(
                            "WARNING: Could not cancel pending order "
                                    + localOrder.getId()
                    );
                }
            }

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            exception.getMessage() != null
                                    ? exception.getMessage()
                                    : "Unable to create payment order"
                    ));
        }
    }

    // Verify Razorpay payment signature.
    @PostMapping("/verify")
    public ResponseEntity<?> verifyPayment(
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        if (request == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Payment details are required"));
        }

        String localOrderId = request.get("localOrderId");
        String razorpayOrderId = request.get("razorpayOrderId");
        String razorpayPaymentId = request.get("razorpayPaymentId");
        String razorpaySignature = request.get("razorpaySignature");

        if (localOrderId == null || localOrderId.isBlank()
                || razorpayOrderId == null || razorpayOrderId.isBlank()
                || razorpayPaymentId == null || razorpayPaymentId.isBlank()
                || razorpaySignature == null || razorpaySignature.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            "All payment verification fields are required"
                    ));
        }

        try {
            boolean verified = razorpayService.verifyPaymentSignature(
                    razorpayOrderId,
                    razorpayPaymentId,
                    razorpaySignature
            );

            if (!verified) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of(
                                "message",
                                "Payment signature verification failed"
                        ));
            }

            // This also checks order ownership and stored Razorpay order ID.
            Order paidOrder = orderService.markPaymentSuccessful(
                    localOrderId,
                    authentication.getName(),
                    razorpayOrderId,
                    razorpayPaymentId
            );

            return ResponseEntity.ok(paidOrder);

        } catch (RazorpayException exception) {

            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of(
                            "message",
                            "Payment verification service is unavailable"
                    ));

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            exception.getMessage()
                    ));
        }
    }
}
