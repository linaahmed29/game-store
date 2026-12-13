package com.gamestore.game_store_api.controller;

import static com.gamestore.game_store_api.error.ApiErrors.badRequest;
import static com.gamestore.game_store_api.error.ApiErrors.notFound;

import com.gamestore.game_store_api.model.Game;
import com.gamestore.game_store_api.model.GamePlatform;
import com.gamestore.game_store_api.model.Review;
import com.gamestore.game_store_api.repository.DeveloperRepository;
import com.gamestore.game_store_api.repository.GamePlatformRepository;
import com.gamestore.game_store_api.repository.GameRepository;
import com.gamestore.game_store_api.repository.ReviewRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/games")
public class GameController {

    private final GameRepository games;
    private final DeveloperRepository developers;
    private final GamePlatformRepository gamePlatforms;
    private final ReviewRepository reviews;

    public GameController(GameRepository games, DeveloperRepository developers,
                          GamePlatformRepository gamePlatforms, ReviewRepository reviews) {
        this.games = games;
        this.developers = developers;
        this.gamePlatforms = gamePlatforms;
        this.reviews = reviews;
    }

    // GET /api/games
    // GET /api/games?search=zelda
    // GET /api/games?genre=RPG
    // GET /api/games?search=gate&genre=RPG
    @GetMapping
    public List<Game> list(@RequestParam(required = false) String search,
                           @RequestParam(required = false) String genre) {
        boolean hasSearch = search != null && !search.isBlank();
        boolean hasGenre = genre != null && !genre.isBlank();
        if (hasSearch && hasGenre) {
            return games.findByTitleContainingIgnoreCaseAndGenreIgnoreCaseOrderByTitle(search, genre);
        }
        if (hasSearch) {
            return games.findByTitleContainingIgnoreCaseOrderByTitle(search);
        }
        if (hasGenre) {
            return games.findByGenreIgnoreCaseOrderByTitle(genre);
        }
        return games.findAll(Sort.by("title"));
    }

    @GetMapping("/{id}")
    public Game get(@PathVariable Integer id) {
        return games.findById(id).orElseThrow(() -> notFound("Game", id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Game create(@Valid @RequestBody Game game) {
        checkDeveloper(game.getDeveloperId());
        game.setGameId(null);
        return games.save(game);
    }

    @PutMapping("/{id}")
    public Game update(@PathVariable Integer id, @Valid @RequestBody Game game) {
        get(id);
        checkDeveloper(game.getDeveloperId());
        game.setGameId(id);
        return games.save(game);
    }

    // Fails with 409 if the game is listed on a platform or has been ordered
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id) {
        games.delete(get(id));
    }

    // Platforms this game is sold on, with price and stock
    @GetMapping("/{id}/platforms")
    public List<GamePlatform> platformsOf(@PathVariable Integer id) {
        get(id);
        return gamePlatforms.findByGameId(id);
    }

    @GetMapping("/{id}/reviews")
    public List<Review> reviewsOf(@PathVariable Integer id) {
        get(id);
        return reviews.findByGameIdOrderByReviewDateDesc(id);
    }

    private void checkDeveloper(Integer developerId) {
        if (!developers.existsById(developerId)) {
            throw badRequest("Developer " + developerId + " does not exist");
        }
    }
}
