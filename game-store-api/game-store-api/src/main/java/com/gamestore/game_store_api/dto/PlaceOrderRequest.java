package com.gamestore.game_store_api.dto;

import java.util.List;

// Body of POST /api/orders, for example:
// { "customerId": 3, "items": [ { "gameId": 9, "platformId": 2, "quantity": 1 } ] }
public record PlaceOrderRequest(Integer customerId, List<Item> items) {

    public record Item(Integer gameId, Integer platformId, Integer quantity) { }
}
