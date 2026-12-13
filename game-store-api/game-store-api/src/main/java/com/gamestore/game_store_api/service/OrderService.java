package com.gamestore.game_store_api.service;

import static com.gamestore.game_store_api.error.ApiErrors.badRequest;
import static com.gamestore.game_store_api.error.ApiErrors.conflict;
import static com.gamestore.game_store_api.error.ApiErrors.notFound;

import com.gamestore.game_store_api.dto.OrderReceipt;
import com.gamestore.game_store_api.dto.PlaceOrderRequest;
import com.gamestore.game_store_api.model.Customer;
import com.gamestore.game_store_api.model.CustomerOrder;
import com.gamestore.game_store_api.model.GamePlatform;
import com.gamestore.game_store_api.model.GamePlatformId;
import com.gamestore.game_store_api.model.OrderItem;
import com.gamestore.game_store_api.repository.CustomerRepository;
import com.gamestore.game_store_api.repository.GamePlatformRepository;
import com.gamestore.game_store_api.repository.LoyaltyAccountRepository;
import com.gamestore.game_store_api.repository.OrderItemRepository;
import com.gamestore.game_store_api.repository.OrderRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Business logic for orders. Each public method runs in one transaction:
// if any step fails, nothing is saved (stock, order and points all roll back together).
@Service
public class OrderService {

    public static final Set<String> STATUSES = Set.of("pending", "shipped", "delivered", "cancelled");

    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final GamePlatformRepository gamePlatforms;
    private final CustomerRepository customers;
    private final LoyaltyAccountRepository loyaltyAccounts;

    public OrderService(OrderRepository orders, OrderItemRepository orderItems,
                        GamePlatformRepository gamePlatforms, CustomerRepository customers,
                        LoyaltyAccountRepository loyaltyAccounts) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.gamePlatforms = gamePlatforms;
        this.customers = customers;
        this.loyaltyAccounts = loyaltyAccounts;
    }

    // Places an order: checks stock, lowers stock, stores the price at time of sale,
    // and gives the customer 1 loyalty point per dollar if they have an account.
    @Transactional
    public OrderReceipt placeOrder(PlaceOrderRequest request) {
        if (request == null || request.customerId() == null) {
            throw badRequest("customerId is required");
        }
        Customer customer = customers.findById(request.customerId())
                .orElseThrow(() -> notFound("Customer", request.customerId()));
        if (request.items() == null || request.items().isEmpty()) {
            throw badRequest("An order needs at least one item");
        }

        // Combine lines for the same game and platform
        Map<GamePlatformId, Integer> quantities = new LinkedHashMap<>();
        for (PlaceOrderRequest.Item item : request.items()) {
            if (item.gameId() == null || item.platformId() == null) {
                throw badRequest("Each item needs a gameId and a platformId");
            }
            int quantity = item.quantity() == null ? 1 : item.quantity();
            if (quantity <= 0) {
                throw badRequest("Quantity must be at least 1");
            }
            quantities.merge(new GamePlatformId(item.gameId(), item.platformId()), quantity, Integer::sum);
        }

        CustomerOrder order = new CustomerOrder();
        order.setCustomerId(customer.getCustomerId());
        order.setOrderDate(LocalDateTime.now());
        order.setStatus("pending");
        order = orders.save(order);
        order.setCustomer(customer);

        List<OrderItem> savedItems = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

        for (Map.Entry<GamePlatformId, Integer> line : quantities.entrySet()) {
            GamePlatformId key = line.getKey();
            int quantity = line.getValue();

            GamePlatform listing = gamePlatforms.findById(key)
                    .orElseThrow(() -> badRequest("Game " + key.getGameId()
                            + " is not sold on platform " + key.getPlatformId()));

            if (listing.getStockQty() < quantity) {
                throw conflict("Only " + listing.getStockQty() + " left of "
                        + listing.getGame().getTitle() + " on " + listing.getPlatform().getName());
            }
            listing.setStockQty(listing.getStockQty() - quantity);

            OrderItem item = orderItems.save(new OrderItem(order.getOrderId(), key.getGameId(),
                    key.getPlatformId(), quantity, listing.getPrice()));
            item.setGamePlatform(listing);
            savedItems.add(item);

            total = total.add(listing.getPrice().multiply(BigDecimal.valueOf(quantity)));
        }

        int pointsEarned = loyaltyAccounts.findById(customer.getCustomerId()).isPresent()
                ? total.intValue() : 0;
        loyaltyAccounts.findById(customer.getCustomerId())
                .ifPresent(account -> account.setPoints(account.getPoints() + pointsEarned));

        return new OrderReceipt(order, savedItems, total, pointsEarned);
    }

    // Changes an order's status. Cancelling puts the games back in stock
    // and takes back the loyalty points. A cancelled order cannot be changed again.
    @Transactional
    public CustomerOrder updateStatus(Integer orderId, String newStatus) {
        if (newStatus == null || !STATUSES.contains(newStatus.toLowerCase())) {
            throw badRequest("status must be one of: pending, shipped, delivered, cancelled");
        }
        String status = newStatus.toLowerCase();
        CustomerOrder order = orders.findById(orderId).orElseThrow(() -> notFound("Order", orderId));

        if ("cancelled".equals(order.getStatus())) {
            if ("cancelled".equals(status)) {
                return order;
            }
            throw conflict("Order " + orderId + " is cancelled and cannot be changed");
        }
        if ("cancelled".equals(status)) {
            restock(order);
        }
        order.setStatus(status);
        return order;
    }

    // Deletes an order and its lines (the database cascades to ORDER_ITEM).
    // If the order was still active, its stock and points are returned first.
    @Transactional
    public void deleteOrder(Integer orderId) {
        CustomerOrder order = orders.findById(orderId).orElseThrow(() -> notFound("Order", orderId));
        if (!"cancelled".equals(order.getStatus())) {
            restock(order);
        }
        orders.delete(order);
    }

    private void restock(CustomerOrder order) {
        BigDecimal total = BigDecimal.ZERO;
        for (OrderItem item : orderItems.findByOrderId(order.getOrderId())) {
            GamePlatform listing = gamePlatforms
                    .findById(new GamePlatformId(item.getGameId(), item.getPlatformId()))
                    .orElse(null);
            if (listing != null) {
                listing.setStockQty(listing.getStockQty() + item.getQuantity());
            }
            total = total.add(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        }
        int points = total.intValue();
        loyaltyAccounts.findById(order.getCustomerId())
                .ifPresent(account -> account.setPoints(Math.max(0, account.getPoints() - points)));
    }
}
