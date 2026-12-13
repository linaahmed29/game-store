package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.Game;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GameRepository extends JpaRepository<Game, Integer> {

    List<Game> findByDeveloperIdOrderByTitle(Integer developerId);

    List<Game> findByTitleContainingIgnoreCaseOrderByTitle(String title);

    List<Game> findByGenreIgnoreCaseOrderByTitle(String genre);

    List<Game> findByTitleContainingIgnoreCaseAndGenreIgnoreCaseOrderByTitle(String title, String genre);
}
