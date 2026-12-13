package com.gamestore.game_store_api.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

// Many-to-many between Game and Platform, with price and stock per platform
@Entity
@Table(name = "game_platform")
@IdClass(GamePlatformId.class)
public class GamePlatform {

    @Id
    @Column(name = "game_id")
    private Integer gameId;

    @Id
    @Column(name = "platform_id")
    private Integer platformId;

    @NotNull
    @DecimalMin("0.00")
    @Column(precision = 6, scale = 2)
    private BigDecimal price;

    @NotNull
    @Min(0)
    private Integer stockQty;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "game_id", insertable = false, updatable = false)
    private Game game;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "platform_id", insertable = false, updatable = false)
    private Platform platform;

    public Integer getGameId() { return gameId; }
    public void setGameId(Integer gameId) { this.gameId = gameId; }

    public Integer getPlatformId() { return platformId; }
    public void setPlatformId(Integer platformId) { this.platformId = platformId; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public Integer getStockQty() { return stockQty; }
    public void setStockQty(Integer stockQty) { this.stockQty = stockQty; }

    public Game getGame() { return game; }
    public void setGame(Game game) { this.game = game; }

    public Platform getPlatform() { return platform; }
    public void setPlatform(Platform platform) { this.platform = platform; }
}
