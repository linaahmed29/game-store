package com.gamestore.game_store_api.model;

import java.io.Serializable;
import java.util.Objects;

// Composite primary key of REVIEW: (customer_id, game_id)
public class ReviewId implements Serializable {

    private Integer customerId;
    private Integer gameId;

    public ReviewId() { }

    public ReviewId(Integer customerId, Integer gameId) {
        this.customerId = customerId;
        this.gameId = gameId;
    }

    public Integer getCustomerId() { return customerId; }
    public Integer getGameId() { return gameId; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ReviewId other)) return false;
        return Objects.equals(customerId, other.customerId) && Objects.equals(gameId, other.gameId);
    }

    @Override
    public int hashCode() { return Objects.hash(customerId, gameId); }
}
