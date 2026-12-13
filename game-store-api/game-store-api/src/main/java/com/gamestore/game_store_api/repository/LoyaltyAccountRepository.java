package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.LoyaltyAccount;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoyaltyAccountRepository extends JpaRepository<LoyaltyAccount, Integer> {
}
