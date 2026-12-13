package com.gamestore.game_store_api.dto;

// Body of PUT /api/orders/{id}/status, for example: { "status": "shipped" }
public record StatusUpdate(String status) { }
