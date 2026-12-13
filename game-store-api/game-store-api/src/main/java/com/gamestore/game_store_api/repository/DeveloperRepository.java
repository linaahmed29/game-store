package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.Developer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeveloperRepository extends JpaRepository<Developer, Integer> {
}
