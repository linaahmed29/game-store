package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.Review;
import com.gamestore.game_store_api.model.ReviewId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, ReviewId> {

    List<Review> findByGameIdOrderByReviewDateDesc(Integer gameId);

    List<Review> findByCustomerIdOrderByReviewDateDesc(Integer customerId);
}
