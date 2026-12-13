package com.gamestore.game_store_api.controller;

import static com.gamestore.game_store_api.error.ApiErrors.notFound;

import com.gamestore.game_store_api.dto.OrderReceipt;
import com.gamestore.game_store_api.dto.PlaceOrderRequest;
import com.gamestore.game_store_api.dto.StatusUpdate;
import com.gamestore.game_store_api.model.CustomerOrder;
import com.gamestore.game_store_api.model.OrderItem;
import com.gamestore.game_store_api.repository.OrderItemRepository;
import com.gamestore.game_store_api.repository.OrderRepository;
import com.gamestore.game_store_api.service.OrderService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final OrderService orderService;

    public OrderController(OrderRepository orders, OrderItemRepository orderItems, OrderService orderService) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.orderService = orderService;
    }

    // GET /api/orders                 newest first
    // GET /api/orders?status=pending  only pending orders
    @GetMapping
    public List<CustomerOrder> list(@RequestParam(required = false) String status) {
        if (status == null || status.isBlank()) {
            return orders.findAllByOrderByOrderDateDesc();
        }
        return orders.findByStatusOrderByOrderDateDesc(status.toLowerCase());
    }

    @GetMapping("/{id}")
    public CustomerOrder get(@PathVariable Integer id) {
        return orders.findById(id).orElseThrow(() -> notFound("Order", id));
    }

    @GetMapping("/{id}/items")
    public List<OrderItem> items(@PathVariable Integer id) {
        get(id);
        return orderItems.findByOrderId(id);
    }

    // Body: { "customerId": 3, "items": [ { "gameId": 9, "platformId": 2, "quantity": 1 } ] }
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderReceipt place(@RequestBody PlaceOrderRequest request) {
        return orderService.placeOrder(request);
    }

    // Body: { "status": "shipped" }  (pending, shipped, delivered or cancelled)
    @PutMapping("/{id}/status")
    public CustomerOrder updateStatus(@PathVariable Integer id, @RequestBody StatusUpdate update) {
        return orderService.updateStatus(id, update == null ? null : update.status());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id) {
        orderService.deleteOrder(id);
    }
}
