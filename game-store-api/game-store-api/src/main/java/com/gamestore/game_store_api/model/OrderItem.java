package com.gamestore.game_store_api.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

// Many-to-many between Orders and GamePlatform.
// unit_price is the price at the time of sale, not today's price.
@Entity
@Table(name = "order_item")
@IdClass(OrderItemId.class)
public class OrderItem {

    @Id
    @Column(name = "order_id")
    private Integer orderId;

    @Id
    @Column(name = "game_id")
    private Integer gameId;

    @Id
    @Column(name = "platform_id")
    private Integer platformId;

    private Integer quantity;

    @Column(precision = 6, scale = 2)
    private BigDecimal unitPrice;

    // Composite foreign key (game_id, platform_id) -> GAME_PLATFORM
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumns({
        @JoinColumn(name = "game_id", referencedColumnName = "game_id", insertable = false, updatable = false),
        @JoinColumn(name = "platform_id", referencedColumnName = "platform_id", insertable = false, updatable = false)
    })
    private GamePlatform gamePlatform;

    public OrderItem() { }

    public OrderItem(Integer orderId, Integer gameId, Integer platformId, Integer quantity, BigDecimal unitPrice) {
        this.orderId = orderId;
        this.gameId = gameId;
        this.platformId = platformId;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }

    public Integer getOrderId() { return orderId; }
    public void setOrderId(Integer orderId) { this.orderId = orderId; }

    public Integer getGameId() { return gameId; }
    public void setGameId(Integer gameId) { this.gameId = gameId; }

    public Integer getPlatformId() { return platformId; }
    public void setPlatformId(Integer platformId) { this.platformId = platformId; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }

    public GamePlatform getGamePlatform() { return gamePlatform; }
    public void setGamePlatform(GamePlatform gamePlatform) { this.gamePlatform = gamePlatform; }
}
