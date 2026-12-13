package com.gamestore.game_store_api.repository;

import com.gamestore.game_store_api.model.CustomerOrder;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<CustomerOrder, Integer> {

    List<CustomerOrder> findAllByOrderByOrderDateDesc();

    List<CustomerOrder> findByCustomerIdOrderByOrderDateDesc(Integer customerId);

    List<CustomerOrder> findByStatusOrderByOrderDateDesc(String status);
}
