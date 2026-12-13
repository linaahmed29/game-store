package com.gamestore.game_store_api.controller;

import static com.gamestore.game_store_api.error.ApiErrors.notFound;

import com.gamestore.game_store_api.model.Developer;
import com.gamestore.game_store_api.model.Game;
import com.gamestore.game_store_api.repository.DeveloperRepository;
import com.gamestore.game_store_api.repository.GameRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/developers")
public class DeveloperController {

    private final DeveloperRepository developers;
    private final GameRepository games;

    public DeveloperController(DeveloperRepository developers, GameRepository games) {
        this.developers = developers;
        this.games = games;
    }

    @GetMapping
    public List<Developer> list() {
        return developers.findAll(Sort.by("name"));
    }

    @GetMapping("/{id}")
    public Developer get(@PathVariable Integer id) {
        return developers.findById(id).orElseThrow(() -> notFound("Developer", id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Developer create(@Valid @RequestBody Developer developer) {
        developer.setDeveloperId(null);
        return developers.save(developer);
    }

    @PutMapping("/{id}")
    public Developer update(@PathVariable Integer id, @Valid @RequestBody Developer developer) {
        get(id);
        developer.setDeveloperId(id);
        return developers.save(developer);
    }

    // Fails with 409 if the developer still has games
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id) {
        developers.delete(get(id));
    }

    @GetMapping("/{id}/games")
    public List<Game> gamesOf(@PathVariable Integer id) {
        get(id);
        return games.findByDeveloperIdOrderByTitle(id);
    }
}
