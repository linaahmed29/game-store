package com.gamestore.game_store_api.model;

import java.io.Serializable;
import java.util.Objects;

// Composite primary key of GAME_PLATFORM: (game_id, platform_id)
public class GamePlatformId implements Serializable {

    private Integer gameId;
    private Integer platformId;

    public GamePlatformId() { }

    public GamePlatformId(Integer gameId, Integer platformId) {
        this.gameId = gameId;
        this.platformId = platformId;
    }

    public Integer getGameId() { return gameId; }
    public Integer getPlatformId() { return platformId; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof GamePlatformId other)) return false;
        return Objects.equals(gameId, other.gameId) && Objects.equals(platformId, other.platformId);
    }

    @Override
    public int hashCode() { return Objects.hash(gameId, platformId); }
}
