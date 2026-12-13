package com.gamestore.game_store_api.controller;

import static com.gamestore.game_store_api.error.ApiErrors.badRequest;
import static com.gamestore.game_store_api.error.ApiErrors.conflict;

import com.gamestore.game_store_api.model.Review;
import com.gamestore.game_store_api.model.ReviewId;
import com.gamestore.game_store_api.repository.CustomerRepository;
import com.gamestore.game_store_api.repository.GameRepository;
import com.gamestore.game_store_api.repository.ReviewRepository;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository reviews;
    private final CustomerRepository customers;
    private final GameRepository games;

    public ReviewController(ReviewRepository reviews, CustomerRepository customers, GameRepository games) {
        this.reviews = reviews;
        this.customers = customers;
        this.games = games;
    }

    @GetMapping
    public List<Review> list() {
        return reviews.findAll(Sort.by(Sort.Direction.DESC, "reviewDate"));
    }

    @GetMapping("/{customerId}/{gameId}")
    public Review get(@PathVariable Integer customerId, @PathVariable Integer gameId) {
        return reviews.findById(new ReviewId(customerId, gameId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Customer " + customerId + " has not reviewed game " + gameId));
    }

    // Body: { "customerId": 4, "gameId": 9, "rating": 5, "comment": "Loved it" }
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Review create(@Valid @RequestBody Review review) {
        if (review.getCustomerId() == null || review.getGameId() == null) {
            throw badRequest("customerId and gameId are required");
        }
        if (!customers.existsById(review.getCustomerId())) {
            throw badRequest("Customer " + review.getCustomerId() + " does not exist");
        }
        if (!games.existsById(review.getGameId())) {
            throw badRequest("Game " + review.getGameId() + " does not exist");
        }
        if (reviews.existsById(new ReviewId(review.getCustomerId(), review.getGameId()))) {
            throw conflict("This customer already reviewed this game. Use PUT to change the review.");
        }
        if (review.getReviewDate() == null) {
            review.setReviewDate(LocalDate.now());
        }
        return reviews.save(review);
    }

    // Body: { "rating": 4, "comment": "Still great" }
    @PutMapping("/{customerId}/{gameId}")
    public Review update(@PathVariable Integer customerId, @PathVariable Integer gameId,
                         @Valid @RequestBody Review review) {
        get(customerId, gameId);
        review.setCustomerId(customerId);
        review.setGameId(gameId);
        review.setReviewDate(LocalDate.now());
        return reviews.save(review);
    }

    @DeleteMapping("/{customerId}/{gameId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer customerId, @PathVariable Integer gameId) {
        reviews.delete(get(customerId, gameId));
    }
}
