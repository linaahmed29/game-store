package com.gamestore.game_store_api.dto;

import com.gamestore.game_store_api.model.CustomerOrder;
import com.gamestore.game_store_api.model.OrderItem;
import java.math.BigDecimal;
import java.util.List;

// What POST /api/orders returns: the new order, its lines, the total and loyalty points earned
public record OrderReceipt(CustomerOrder order, List<OrderItem> items, BigDecimal total, int pointsEarned) { }
