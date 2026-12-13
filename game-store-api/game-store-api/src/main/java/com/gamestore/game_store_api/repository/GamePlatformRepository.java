package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.GamePlatform;
import com.gamestore.game_store_api.model.GamePlatformId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GamePlatformRepository extends JpaRepository<GamePlatform, GamePlatformId> {

    List<GamePlatform> findByGameId(Integer gameId);

    List<GamePlatform> findByPlatformId(Integer platformId);
}
