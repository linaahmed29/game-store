package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.Platform;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlatformRepository extends JpaRepository<Platform, Integer> {
}
