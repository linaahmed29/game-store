package com.gamestore.game_store_api.error;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// Small helpers so controllers can write: throw ApiErrors.notFound("Game", id);
public final class ApiErrors {

    private ApiErrors() { }

    public static ResponseStatusException notFound(String what, Object id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, what + " " + id + " not found");
    }

    public static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    public static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
