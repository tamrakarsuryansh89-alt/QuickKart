
package com.quickkart.service;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import com.razorpay.Order;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class RazorpayService {

    @Value("${razorpay.key.id}")
    private String keyId;

    @Value("${razorpay.key.secret}")
    private String keySecret;

    public String getKeyId() {
        return keyId;
    }

    public Order createRazorpayOrder(
            String localOrderId,
            double totalAmount) throws RazorpayException {

        if (localOrderId == null || localOrderId.isBlank()) {
            throw new IllegalArgumentException(
                    "Local order ID is required");
        }

        if (!Double.isFinite(totalAmount) || totalAmount <= 0) {
            throw new IllegalArgumentException(
                    "Order amount must be greater than zero");
        }

        long amountInPaise = BigDecimal.valueOf(totalAmount)
                .multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValueExact();

        RazorpayClient razorpayClient =
                new RazorpayClient(keyId, keySecret);

        JSONObject options = new JSONObject();
        options.put("amount", amountInPaise);
        options.put("currency", "INR");
        options.put("receipt", localOrderId);

        return razorpayClient.orders.create(options);
    }

    public boolean verifyPaymentSignature(
            String razorpayOrderId,
            String razorpayPaymentId,
            String razorpaySignature) throws RazorpayException {

        if (razorpayOrderId == null || razorpayOrderId.isBlank()
                || razorpayPaymentId == null || razorpayPaymentId.isBlank()
                || razorpaySignature == null || razorpaySignature.isBlank()) {
            return false;
        }

        JSONObject attributes = new JSONObject();
        attributes.put("razorpay_order_id", razorpayOrderId);
        attributes.put("razorpay_payment_id", razorpayPaymentId);
        attributes.put("razorpay_signature", razorpaySignature);

        return Utils.verifyPaymentSignature(attributes, keySecret);
    }
}
