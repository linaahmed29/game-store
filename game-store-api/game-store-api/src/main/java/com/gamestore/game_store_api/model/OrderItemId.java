package com.gamestore.game_store_api.model;

import java.io.Serializable;
import java.util.Objects;

// Composite primary key of ORDER_ITEM: (order_id, game_id, platform_id)
public class OrderItemId implements Serializable {

    private Integer orderId;
    private Integer gameId;
    private Integer platformId;

    public OrderItemId() { }

    public OrderItemId(Integer orderId, Integer gameId, Integer platformId) {
        this.orderId = orderId;
        this.gameId = gameId;
        this.platformId = platformId;
    }

    public Integer getOrderId() { return orderId; }
    public Integer getGameId() { return gameId; }
    public Integer getPlatformId() { return platformId; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof OrderItemId other)) return false;
        return Objects.equals(orderId, other.orderId)
                && Objects.equals(gameId, other.gameId)
                && Objects.equals(platformId, other.platformId);
    }

    @Override
    public int hashCode() { return Objects.hash(orderId, gameId, platformId); }
}
