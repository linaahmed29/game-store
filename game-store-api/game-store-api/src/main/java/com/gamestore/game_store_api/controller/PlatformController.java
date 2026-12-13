package com.gamestore.game_store_api.controller;

import static com.gamestore.game_store_api.error.ApiErrors.notFound;

import com.gamestore.game_store_api.model.GamePlatform;
import com.gamestore.game_store_api.model.Platform;
import com.gamestore.game_store_api.repository.GamePlatformRepository;
import com.gamestore.game_store_api.repository.PlatformRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/platforms")
public class PlatformController {

    private final PlatformRepository platforms;
    private final GamePlatformRepository gamePlatforms;

    public PlatformController(PlatformRepository platforms, GamePlatformRepository gamePlatforms) {
        this.platforms = platforms;
        this.gamePlatforms = gamePlatforms;
    }

    @GetMapping
    public List<Platform> list() {
        return platforms.findAll(Sort.by("name"));
    }

    @GetMapping("/{id}")
    public Platform get(@PathVariable Integer id) {
        return platforms.findById(id).orElseThrow(() -> notFound("Platform", id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Platform create(@Valid @RequestBody Platform platform) {
        platform.setPlatformId(null);
        return platforms.save(platform);
    }

    @PutMapping("/{id}")
    public Platform update(@PathVariable Integer id, @Valid @RequestBody Platform platform) {
        get(id);
        platform.setPlatformId(id);
        return platforms.save(platform);
    }

    // Fails with 409 if games are still listed on this platform
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id) {
        platforms.delete(get(id));
    }

    // Games sold on this platform, with price and stock
    @GetMapping("/{id}/games")
    public List<GamePlatform> gamesOn(@PathVariable Integer id) {
        get(id);
        return gamePlatforms.findByPlatformId(id);
    }
}
