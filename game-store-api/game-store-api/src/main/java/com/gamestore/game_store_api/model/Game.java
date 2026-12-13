package com.gamestore.game_store_api.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

// Many-to-one with Developer
@Entity
@Table(name = "game")
public class Game {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer gameId;

    // Written by the API (the foreign key value)
    @NotNull
    @Column(name = "developer_id")
    private Integer developerId;

    @NotBlank @Size(max = 150)
    private String title;

    @NotBlank @Size(max = 50)
    private String genre;

    @NotNull
    private LocalDate releaseDate;

    @NotNull
    @Pattern(regexp = "E|E10\\+|T|M", message = "must be E, E10+, T or M")
    private String esrbRating;

    // Read-only: the full developer, included in JSON responses
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "developer_id", insertable = false, updatable = false)
    private Developer developer;

    public Integer getGameId() { return gameId; }
    public void setGameId(Integer gameId) { this.gameId = gameId; }

    public Integer getDeveloperId() { return developerId; }
    public void setDeveloperId(Integer developerId) { this.developerId = developerId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getGenre() { return genre; }
    public void setGenre(String genre) { this.genre = genre; }

    public LocalDate getReleaseDate() { return releaseDate; }
    public void setReleaseDate(LocalDate releaseDate) { this.releaseDate = releaseDate; }

    public String getEsrbRating() { return esrbRating; }
    public void setEsrbRating(String esrbRating) { this.esrbRating = esrbRating; }

    public Developer getDeveloper() { return developer; }
    public void setDeveloper(Developer developer) { this.developer = developer; }
}
