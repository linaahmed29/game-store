package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.OrderItem;
import com.gamestore.game_store_api.model.OrderItemId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, OrderItemId> {

    List<OrderItem> findByOrderId(Integer orderId);
}
