package com.quickkart.service;

import com.quickkart.model.Order;
import com.quickkart.model.OrderItem;
import com.quickkart.model.Product;
import com.quickkart.repository.OrderRepository;
import com.quickkart.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

@Service
public class AnalyticsService {

    private static final String STATUS_CANCELLED = "CANCELLED";
    private static final String STATUS_PENDING_PAYMENT = "PENDING_PAYMENT";
    private static final String STATUS_UNKNOWN = "UNKNOWN";
    private static final String PAYMENT_STATUS_PAID = "PAID";
    private static final String PAYMENT_METHOD_RAZORPAY = "RAZORPAY";
    private static final String PAYMENT_METHOD_COD = "COD";
    private static final String UNCATEGORIZED = "Uncategorized";
    private static final String ORDER_VALUE_NOTE
            = "Calculated from active non-cancelled, non-pending-payment order totals (includes uncollected COD orders); does not represent verified paid revenue.";
    private static final String VERIFIED_PAID_REVENUE_NOTE
            = "Calculated only from verified paid orders (confirmed Razorpay payments and admin-confirmed COD collections); pending, failed, unverified, and cancelled orders are excluded.";

    private static final List<String> KNOWN_ORDER_STATUSES = List.of(
            "PENDING_PAYMENT",
            "PLACED",
            "CONFIRMED",
            "PROCESSING",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "CANCELLED"
    );

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public AnalyticsService(
            OrderRepository orderRepository,
            ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    /**
     * Computes an admin analytics summary from existing orders and products.
     */
    public AnalyticsSummary getAnalyticsSummary() {
        List<Order> rawOrders = orderRepository.findAll();
        List<Product> rawProducts = productRepository.findAll();

        List<Order> orders = rawOrders != null ? rawOrders : Collections.emptyList();
        List<Product> products = rawProducts != null ? rawProducts : Collections.emptyList();

        Map<String, Product> productsById = indexProductsById(products);

        OrderMetrics orderMetrics = calculateOrderMetrics(orders, productsById);
        List<CategoryDistribution> categoryDistribution = calculateCategoryDistribution(products);
        InventorySummary inventorySummary = calculateInventorySummary(products);

        return new AnalyticsSummary(
                orderMetrics.totalOrders,
                orderMetrics.nonCancelledOrders,
                orderMetrics.cancelledOrders,
                roundTwoDecimals(orderMetrics.nonCancelledOrderValue),
                roundTwoDecimals(orderMetrics.averageOrderValue),
                ORDER_VALUE_NOTE,
                roundTwoDecimals(orderMetrics.verifiedPaidRevenue),
                VERIFIED_PAID_REVENUE_NOTE,
                orderMetrics.uniqueCustomers,
                orderMetrics.ordersByStatus,
                orderMetrics.dailyTrends,
                orderMetrics.topProducts,
                categoryDistribution,
                inventorySummary
        );
    }

    private Map<String, Product> indexProductsById(List<Product> products) {
        Map<String, Product> byId = new HashMap<>();
        for (Product product : products) {
            if (product != null && product.getId() != null && !product.getId().isBlank()) {
                byId.put(product.getId(), product);
            }
        }
        return byId;
    }

    private OrderMetrics calculateOrderMetrics(
            List<Order> orders,
            Map<String, Product> productsById) {

        long totalOrders = 0;
        long nonCancelledOrders = 0;
        long cancelledOrders = 0;
        double nonCancelledOrderValue = 0.0;
        double verifiedPaidRevenue = 0.0;

        Set<String> customerKeys = new HashSet<>();
        Map<String, Long> ordersByStatus = initializeStatusCounts();
        Map<LocalDate, DailyAccumulator> dailyAccumulators = new TreeMap<>();
        Map<String, ProductAccumulator> productAccumulators = new HashMap<>();

        for (Order order : orders) {
            if (order == null) {
                continue;
            }

            totalOrders++;

            String status = normalizeStatus(order.getStatus());
            ordersByStatus.merge(status, 1L, Long::sum);

            String customerKey = resolveCustomerKey(order);
            if (customerKey != null) {
                customerKeys.add(customerKey);
            }

            if (STATUS_CANCELLED.equals(status)) {
                cancelledOrders++;
                continue;
            }

            if (STATUS_PENDING_PAYMENT.equals(status)) {
                continue;
            }

            nonCancelledOrders++;
            double orderTotal = safeAmount(order.getTotal());
            nonCancelledOrderValue += orderTotal;

            if (isVerifiedPaidOrder(order, status)) {
                verifiedPaidRevenue += orderTotal;
            }

            if (order.getCreatedAt() != null) {
                LocalDate orderDate = order.getCreatedAt()
                        .atZone(ZoneOffset.UTC)
                        .toLocalDate();
                DailyAccumulator daily = dailyAccumulators.computeIfAbsent(
                        orderDate,
                        ignored -> new DailyAccumulator()
                );
                daily.orderCount++;
                daily.orderValue += orderTotal;
            }

            accumulateOrderItems(order.getItems(), productsById, productAccumulators);
        }

        double averageOrderValue = nonCancelledOrders > 0
                ? nonCancelledOrderValue / nonCancelledOrders
                : 0.0;

        List<DailyOrderValueTrend> dailyTrends = buildDailyTrends(dailyAccumulators);
        List<TopProductStat> topProducts = buildTopProducts(productAccumulators);

        return new OrderMetrics(
                totalOrders,
                nonCancelledOrders,
                cancelledOrders,
                nonCancelledOrderValue,
                averageOrderValue,
                verifiedPaidRevenue,
                customerKeys.size(),
                ordersByStatus,
                dailyTrends,
                topProducts
        );
    }

    private boolean isVerifiedPaidOrder(Order order, String normalizedStatus) {
        if (STATUS_CANCELLED.equals(normalizedStatus)
                || STATUS_PENDING_PAYMENT.equals(normalizedStatus)) {
            return false;
        }

        String paymentStatus = trimToNull(order.getPaymentStatus());
        if (!PAYMENT_STATUS_PAID.equalsIgnoreCase(paymentStatus)) {
            return false;
        }

        if (order.getPaymentVerifiedAt() == null) {
            return false;
        }

        String paymentMethod = trimToNull(order.getPaymentMethod());
        if (PAYMENT_METHOD_RAZORPAY.equalsIgnoreCase(paymentMethod)) {
            return trimToNull(order.getRazorpayPaymentId()) != null;
        }

        return PAYMENT_METHOD_COD.equalsIgnoreCase(paymentMethod);
    }

    private Map<String, Long> initializeStatusCounts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (String status : KNOWN_ORDER_STATUSES) {
            counts.put(status, 0L);
        }
        return counts;
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            return STATUS_UNKNOWN;
        }
        return status.trim().toUpperCase();
    }

    private String resolveCustomerKey(Order order) {
        if (order.getUserId() != null && !order.getUserId().isBlank()) {
            return "USER:" + order.getUserId().trim();
        }
        if (order.getPhone() != null && !order.getPhone().isBlank()) {
            return "PHONE:" + order.getPhone().trim();
        }
        return null;
    }

    private void accumulateOrderItems(
            List<OrderItem> items,
            Map<String, Product> productsById,
            Map<String, ProductAccumulator> productAccumulators) {

        if (items == null || items.isEmpty()) {
            return;
        }

        for (OrderItem item : items) {
            if (item == null || item.getQuantity() <= 0) {
                continue;
            }

            String productId = trimToNull(item.getProductId());
            String itemName = trimToNull(item.getName());
            if (productId == null && itemName == null) {
                continue;
            }

            String key = productId != null ? "ID:" + productId : "NAME:" + itemName.toLowerCase();
            Product catalogProduct = productId != null ? productsById.get(productId) : null;

            String resolvedName = resolveProductName(itemName, catalogProduct);
            String resolvedCategory = catalogProduct != null
                    ? normalizeCategory(catalogProduct.getCategory())
                    : null;

            double itemOrderValue = resolveItemOrderValue(item);

            ProductAccumulator acc = productAccumulators.computeIfAbsent(
                    key,
                    ignored -> new ProductAccumulator(productId, resolvedName, resolvedCategory)
            );
            acc.unitsOrdered += item.getQuantity();
            acc.orderValue += itemOrderValue;
        }
    }

    private String resolveProductName(String itemName, Product catalogProduct) {
        if (itemName != null) {
            return itemName;
        }
        if (catalogProduct != null) {
            String catalogName = trimToNull(catalogProduct.getName());
            if (catalogName != null) {
                return catalogName;
            }
        }
        return "Unknown Product";
    }

    private double resolveItemOrderValue(OrderItem item) {
        double subtotal = safeAmount(item.getSubtotal());
        if (subtotal > 0.0) {
            return subtotal;
        }
        double unitPrice = safeAmount(item.getPrice());
        return unitPrice * item.getQuantity();
    }

    private List<DailyOrderValueTrend> buildDailyTrends(
            Map<LocalDate, DailyAccumulator> dailyAccumulators) {

        List<DailyOrderValueTrend> trends = new ArrayList<>(dailyAccumulators.size());
        for (Map.Entry<LocalDate, DailyAccumulator> entry : dailyAccumulators.entrySet()) {
            DailyAccumulator acc = entry.getValue();
            trends.add(new DailyOrderValueTrend(
                    entry.getKey().toString(),
                    acc.orderCount,
                    roundTwoDecimals(acc.orderValue)
            ));
        }
        return trends;
    }

    private List<TopProductStat> buildTopProducts(
            Map<String, ProductAccumulator> productAccumulators) {

        return productAccumulators.values().stream()
                .sorted(Comparator
                        .comparingLong((ProductAccumulator a) -> a.unitsOrdered).reversed()
                        .thenComparing(Comparator.comparingDouble((ProductAccumulator a) -> a.orderValue).reversed())
                        .thenComparing(a -> a.name, String.CASE_INSENSITIVE_ORDER))
                .limit(5)
                .map(acc -> new TopProductStat(
                        acc.productId,
                        acc.name,
                        acc.category,
                        acc.unitsOrdered,
                        roundTwoDecimals(acc.orderValue)
                ))
                .toList();
    }

    private List<CategoryDistribution> calculateCategoryDistribution(List<Product> products) {
        Map<String, CategoryAccumulator> categories = new HashMap<>();

        for (Product product : products) {
            if (product == null) {
                continue;
            }
            String category = normalizeCategory(product.getCategory());
            int stock = safeNonNegativeInt(product.getStockQuantity());

            CategoryAccumulator acc = categories.computeIfAbsent(
                    category,
                    ignored -> new CategoryAccumulator(category)
            );
            acc.productCount++;
            acc.totalStockUnits += stock;
        }

        return categories.values().stream()
                .sorted(Comparator
                        .comparingLong((CategoryAccumulator a) -> a.productCount).reversed()
                        .thenComparing(a -> a.category, String.CASE_INSENSITIVE_ORDER))
                .map(acc -> new CategoryDistribution(
                        acc.category,
                        acc.productCount,
                        acc.totalStockUnits
                ))
                .toList();
    }

    private InventorySummary calculateInventorySummary(List<Product> products) {
        long totalProducts = 0;
        long totalStockUnits = 0;
        double totalInventoryValue = 0.0;
        long inStockCount = 0;

        List<StockAlertProduct> lowStockProducts = new ArrayList<>();
        List<StockAlertProduct> outOfStockProducts = new ArrayList<>();

        for (Product product : products) {
            if (product == null) {
                continue;
            }

            totalProducts++;
            int stockQuantity = safeNonNegativeInt(product.getStockQuantity());
            int lowStockThreshold = safeNonNegativeInt(product.getLowStockThreshold());
            double price = safeAmount(product.getPrice());

            totalStockUnits += stockQuantity;
            totalInventoryValue += price * stockQuantity;

            String name = trimToNull(product.getName());
            if (name == null) {
                name = "Unnamed Product";
            }
            String category = normalizeCategory(product.getCategory());

            if (stockQuantity > 0) {
                inStockCount++;
            } else {
                outOfStockProducts.add(new StockAlertProduct(
                        product.getId(),
                        name,
                        category,
                        stockQuantity,
                        lowStockThreshold
                ));
            }

            if (stockQuantity > 0 && stockQuantity <= lowStockThreshold) {
                lowStockProducts.add(new StockAlertProduct(
                        product.getId(),
                        name,
                        category,
                        stockQuantity,
                        lowStockThreshold
                ));
            }
        }

        lowStockProducts.sort(Comparator
                .comparingInt(StockAlertProduct::getStockQuantity)
                .thenComparing(StockAlertProduct::getName, String.CASE_INSENSITIVE_ORDER));

        outOfStockProducts.sort(Comparator
                .comparing(StockAlertProduct::getName, String.CASE_INSENSITIVE_ORDER));

        return new InventorySummary(
                totalProducts,
                totalStockUnits,
                roundTwoDecimals(totalInventoryValue),
                inStockCount,
                lowStockProducts.size(),
                outOfStockProducts.size(),
                lowStockProducts,
                outOfStockProducts
        );
    }

    private String normalizeCategory(String category) {
        String trimmed = trimToNull(category);
        return trimmed != null ? trimmed : UNCATEGORIZED;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private int safeNonNegativeInt(Integer value) {
        if (value == null) {
            return 0;
        }
        return Math.max(0, value);
    }

    private double safeAmount(double value) {
        if (!Double.isFinite(value) || value < 0.0) {
            return 0.0;
        }
        return value;
    }

    private double roundTwoDecimals(double value) {
        if (!Double.isFinite(value)) {
            return 0.0;
        }
        return BigDecimal.valueOf(value)
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue();
    }

    private static final class OrderMetrics {

        private final long totalOrders;
        private final long nonCancelledOrders;
        private final long cancelledOrders;
        private final double nonCancelledOrderValue;
        private final double averageOrderValue;
        private final double verifiedPaidRevenue;
        private final long uniqueCustomers;
        private final Map<String, Long> ordersByStatus;
        private final List<DailyOrderValueTrend> dailyTrends;
        private final List<TopProductStat> topProducts;

        private OrderMetrics(
                long totalOrders,
                long nonCancelledOrders,
                long cancelledOrders,
                double nonCancelledOrderValue,
                double averageOrderValue,
                double verifiedPaidRevenue,
                long uniqueCustomers,
                Map<String, Long> ordersByStatus,
                List<DailyOrderValueTrend> dailyTrends,
                List<TopProductStat> topProducts) {
            this.totalOrders = totalOrders;
            this.nonCancelledOrders = nonCancelledOrders;
            this.cancelledOrders = cancelledOrders;
            this.nonCancelledOrderValue = nonCancelledOrderValue;
            this.averageOrderValue = averageOrderValue;
            this.verifiedPaidRevenue = verifiedPaidRevenue;
            this.uniqueCustomers = uniqueCustomers;
            this.ordersByStatus = ordersByStatus;
            this.dailyTrends = dailyTrends;
            this.topProducts = topProducts;
        }
    }

    private static final class DailyAccumulator {

        private long orderCount = 0;
        private double orderValue = 0.0;
    }

    private static final class ProductAccumulator {

        private final String productId;
        private final String name;
        private final String category;
        private long unitsOrdered = 0;
        private double orderValue = 0.0;

        private ProductAccumulator(String productId, String name, String category) {
            this.productId = productId;
            this.name = name;
            this.category = category;
        }
    }

    private static final class CategoryAccumulator {

        private final String category;
        private long productCount = 0;
        private long totalStockUnits = 0;

        private CategoryAccumulator(String category) {
            this.category = category;
        }
    }

    public static class AnalyticsSummary {

        private final long totalOrders;
        private final long nonCancelledOrders;
        private final long cancelledOrders;
        private final double nonCancelledOrderValue;
        private final double averageOrderValue;
        private final String orderValueNote;
        private final double verifiedPaidRevenue;
        private final String verifiedPaidRevenueNote;
        private final long uniqueCustomers;
        private final Map<String, Long> ordersByStatus;
        private final List<DailyOrderValueTrend> dailyOrderValueTrends;
        private final List<TopProductStat> topProducts;
        private final List<CategoryDistribution> categoryDistribution;
        private final InventorySummary inventory;

        public AnalyticsSummary(
                long totalOrders,
                long nonCancelledOrders,
                long cancelledOrders,
                double nonCancelledOrderValue,
                double averageOrderValue,
                String orderValueNote,
                double verifiedPaidRevenue,
                String verifiedPaidRevenueNote,
                long uniqueCustomers,
                Map<String, Long> ordersByStatus,
                List<DailyOrderValueTrend> dailyOrderValueTrends,
                List<TopProductStat> topProducts,
                List<CategoryDistribution> categoryDistribution,
                InventorySummary inventory) {
            this.totalOrders = totalOrders;
            this.nonCancelledOrders = nonCancelledOrders;
            this.cancelledOrders = cancelledOrders;
            this.nonCancelledOrderValue = nonCancelledOrderValue;
            this.averageOrderValue = averageOrderValue;
            this.orderValueNote = orderValueNote;
            this.verifiedPaidRevenue = verifiedPaidRevenue;
            this.verifiedPaidRevenueNote = verifiedPaidRevenueNote;
            this.uniqueCustomers = uniqueCustomers;
            this.ordersByStatus = ordersByStatus;
            this.dailyOrderValueTrends = dailyOrderValueTrends;
            this.topProducts = topProducts;
            this.categoryDistribution = categoryDistribution;
            this.inventory = inventory;
        }

        public long getTotalOrders() {
            return totalOrders;
        }

        public long getNonCancelledOrders() {
            return nonCancelledOrders;
        }

        public long getCancelledOrders() {
            return cancelledOrders;
        }

        public double getNonCancelledOrderValue() {
            return nonCancelledOrderValue;
        }

        public double getAverageOrderValue() {
            return averageOrderValue;
        }

        public String getOrderValueNote() {
            return orderValueNote;
        }

        public double getVerifiedPaidRevenue() {
            return verifiedPaidRevenue;
        }

        public String getVerifiedPaidRevenueNote() {
            return verifiedPaidRevenueNote;
        }

        public long getUniqueCustomers() {
            return uniqueCustomers;
        }

        public Map<String, Long> getOrdersByStatus() {
            return ordersByStatus;
        }

        public List<DailyOrderValueTrend> getDailyOrderValueTrends() {
            return dailyOrderValueTrends;
        }

        public List<TopProductStat> getTopProducts() {
            return topProducts;
        }

        public List<CategoryDistribution> getCategoryDistribution() {
            return categoryDistribution;
        }

        public InventorySummary getInventory() {
            return inventory;
        }
    }

    public static class DailyOrderValueTrend {

        private final String date;
        private final long orderCount;
        private final double orderValue;

        public DailyOrderValueTrend(String date, long orderCount, double orderValue) {
            this.date = date;
            this.orderCount = orderCount;
            this.orderValue = orderValue;
        }

        public String getDate() {
            return date;
        }

        public long getOrderCount() {
            return orderCount;
        }

        public double getOrderValue() {
            return orderValue;
        }
    }

    public static class TopProductStat {

        private final String productId;
        private final String name;
        private final String category;
        private final long unitsOrdered;
        private final double orderValue;

        public TopProductStat(
                String productId,
                String name,
                String category,
                long unitsOrdered,
                double orderValue) {
            this.productId = productId;
            this.name = name;
            this.category = category;
            this.unitsOrdered = unitsOrdered;
            this.orderValue = orderValue;
        }

        public String getProductId() {
            return productId;
        }

        public String getName() {
            return name;
        }

        public String getCategory() {
            return category;
        }

        public long getUnitsOrdered() {
            return unitsOrdered;
        }

        public double getOrderValue() {
            return orderValue;
        }
    }

    public static class CategoryDistribution {

        private final String category;
        private final long productCount;
        private final long totalStockUnits;

        public CategoryDistribution(String category, long productCount, long totalStockUnits) {
            this.category = category;
            this.productCount = productCount;
            this.totalStockUnits = totalStockUnits;
        }

        public String getCategory() {
            return category;
        }

        public long getProductCount() {
            return productCount;
        }

        public long getTotalStockUnits() {
            return totalStockUnits;
        }
    }

    public static class InventorySummary {

        private final long totalProducts;
        private final long totalStockUnits;
        private final double totalInventoryValue;
        private final long inStockCount;
        private final long lowStockCount;
        private final long outOfStockCount;
        private final List<StockAlertProduct> lowStockProducts;
        private final List<StockAlertProduct> outOfStockProducts;

        public InventorySummary(
                long totalProducts,
                long totalStockUnits,
                double totalInventoryValue,
                long inStockCount,
                long lowStockCount,
                long outOfStockCount,
                List<StockAlertProduct> lowStockProducts,
                List<StockAlertProduct> outOfStockProducts) {
            this.totalProducts = totalProducts;
            this.totalStockUnits = totalStockUnits;
            this.totalInventoryValue = totalInventoryValue;
            this.inStockCount = inStockCount;
            this.lowStockCount = lowStockCount;
            this.outOfStockCount = outOfStockCount;
            this.lowStockProducts = lowStockProducts;
            this.outOfStockProducts = outOfStockProducts;
        }

        public long getTotalProducts() {
            return totalProducts;
        }

        public long getTotalStockUnits() {
            return totalStockUnits;
        }

        public double getTotalInventoryValue() {
            return totalInventoryValue;
        }

        public long getInStockCount() {
            return inStockCount;
        }

        public long getLowStockCount() {
            return lowStockCount;
        }

        public long getOutOfStockCount() {
            return outOfStockCount;
        }

        public List<StockAlertProduct> getLowStockProducts() {
            return lowStockProducts;
        }

        public List<StockAlertProduct> getOutOfStockProducts() {
            return outOfStockProducts;
        }
    }

    public static class StockAlertProduct {

        private final String id;
        private final String name;
        private final String category;
        private final int stockQuantity;
        private final int lowStockThreshold;

        public StockAlertProduct(
                String id,
                String name,
                String category,
                int stockQuantity,
                int lowStockThreshold) {
            this.id = id;
            this.name = name;
            this.category = category;
            this.stockQuantity = stockQuantity;
            this.lowStockThreshold = lowStockThreshold;
        }

        public String getId() {
            return id;
        }

        public String getName() {
            return name;
        }

        public String getCategory() {
            return category;
        }

        public int getStockQuantity() {
            return stockQuantity;
        }

        public int getLowStockThreshold() {
            return lowStockThreshold;
        }
    }
}
