package com.gamestore.game_store_api.controller;

import static com.gamestore.game_store_api.error.ApiErrors.badRequest;
import static com.gamestore.game_store_api.error.ApiErrors.conflict;

import com.gamestore.game_store_api.model.GamePlatform;
import com.gamestore.game_store_api.model.GamePlatformId;
import com.gamestore.game_store_api.repository.GamePlatformRepository;
import com.gamestore.game_store_api.repository.GameRepository;
import com.gamestore.game_store_api.repository.PlatformRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

// Store listings: which game is sold on which platform, at what price, with how much stock
@RestController
@RequestMapping("/api/listings")
public class GamePlatformController {

    private final GamePlatformRepository gamePlatforms;
    private final GameRepository games;
    private final PlatformRepository platforms;

    public GamePlatformController(GamePlatformRepository gamePlatforms, GameRepository games,
                                  PlatformRepository platforms) {
        this.gamePlatforms = gamePlatforms;
        this.games = games;
        this.platforms = platforms;
    }

    @GetMapping
    public List<GamePlatform> list() {
        return gamePlatforms.findAll();
    }

    @GetMapping("/{gameId}/{platformId}")
    public GamePlatform get(@PathVariable Integer gameId, @PathVariable Integer platformId) {
        return gamePlatforms.findById(new GamePlatformId(gameId, platformId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Game " + gameId + " is not listed on platform " + platformId));
    }

    // Body: { "gameId": 3, "platformId": 6, "price": 59.99, "stockQty": 10 }
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GamePlatform create(@Valid @RequestBody GamePlatform listing) {
        if (listing.getGameId() == null || listing.getPlatformId() == null) {
            throw badRequest("gameId and platformId are required");
        }
        if (!games.existsById(listing.getGameId())) {
            throw badRequest("Game " + listing.getGameId() + " does not exist");
        }
        if (!platforms.existsById(listing.getPlatformId())) {
            throw badRequest("Platform " + listing.getPlatformId() + " does not exist");
        }
        if (gamePlatforms.existsById(new GamePlatformId(listing.getGameId(), listing.getPlatformId()))) {
            throw conflict("This game is already listed on this platform");
        }
        return gamePlatforms.save(listing);
    }

    // Body: { "price": 49.99, "stockQty": 25 }
    @PutMapping("/{gameId}/{platformId}")
    public GamePlatform update(@PathVariable Integer gameId, @PathVariable Integer platformId,
                               @Valid @RequestBody GamePlatform listing) {
        get(gameId, platformId);
        listing.setGameId(gameId);
        listing.setPlatformId(platformId);
        return gamePlatforms.save(listing);
    }

    // Fails with 409 if this listing has been ordered
    @DeleteMapping("/{gameId}/{platformId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer gameId, @PathVariable Integer platformId) {
        gamePlatforms.delete(get(gameId, platformId));
    }
}
