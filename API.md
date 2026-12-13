# Game Store REST API

Base URL: `http://localhost:8080`

All requests and responses use JSON. Errors come back as `{ "status": 404, "message": "Game 99 not found" }`.

| Status | Meaning |
| --- | --- |
| 200 | OK |
| 201 | Created |
| 204 | Deleted (no body) |
| 400 | Bad input (missing field, invalid value, unknown id) |
| 404 | Not found |
| 409 | Conflict (duplicate, not enough stock, or record still used by other data) |

## Customers

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/customers` | All customers |
| GET | `/api/customers?search=an` | Customers whose name or email contains "an" |
| GET | `/api/customers/{id}` | One customer |
| POST | `/api/customers` | Add a customer |
| PUT | `/api/customers/{id}` | Update a customer |
| DELETE | `/api/customers/{id}` | Delete a customer (409 if they have orders) |
| GET | `/api/customers/{id}/orders` | A customer's orders |
| GET | `/api/customers/{id}/reviews` | A customer's reviews |
| GET | `/api/customers/{id}/loyalty` | A customer's loyalty account |
| PUT | `/api/customers/{id}/loyalty` | Create or update the loyalty account |
| DELETE | `/api/customers/{id}/loyalty` | Remove the loyalty account |

Example body for POST: `{ "firstName": "Lina", "lastName": "Ahmed", "email": "lina@example.com", "phone": "617-555-0199" }`

## Developers

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/developers` | All developers |
| GET | `/api/developers/{id}` | One developer |
| POST | `/api/developers` | Add a developer |
| PUT | `/api/developers/{id}` | Update a developer |
| DELETE | `/api/developers/{id}` | Delete a developer (409 if they have games) |
| GET | `/api/developers/{id}/games` | Games by this developer |

## Games

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/games` | All games |
| GET | `/api/games?search=ring&genre=RPG` | Filter by title and/or genre |
| GET | `/api/games/{id}` | One game, with its developer |
| POST | `/api/games` | Add a game |
| PUT | `/api/games/{id}` | Update a game |
| DELETE | `/api/games/{id}` | Delete a game (409 if listed or ordered) |
| GET | `/api/games/{id}/platforms` | Platforms it is sold on, with price and stock |
| GET | `/api/games/{id}/reviews` | Its reviews |

Example body for POST: `{ "developerId": 8, "title": "Hades II", "genre": "Roguelike", "releaseDate": "2025-09-25", "esrbRating": "T" }`

## Platforms

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/platforms` | All platforms |
| GET | `/api/platforms/{id}` | One platform |
| POST | `/api/platforms` | Add a platform |
| PUT | `/api/platforms/{id}` | Update a platform |
| DELETE | `/api/platforms/{id}` | Delete a platform (409 if games are listed on it) |
| GET | `/api/platforms/{id}/games` | Games sold on this platform |

## Listings (GAME_PLATFORM: price and stock)

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/listings` | All listings |
| GET | `/api/listings/{gameId}/{platformId}` | One listing |
| POST | `/api/listings` | List a game on a platform |
| PUT | `/api/listings/{gameId}/{platformId}` | Change price or stock |
| DELETE | `/api/listings/{gameId}/{platformId}` | Remove a listing (409 if it was ordered) |

Example body for POST: `{ "gameId": 3, "platformId": 6, "price": 59.99, "stockQty": 10 }`

## Orders

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/orders` | All orders, newest first |
| GET | `/api/orders?status=pending` | Orders with one status |
| GET | `/api/orders/{id}` | One order |
| GET | `/api/orders/{id}/items` | The order's lines |
| POST | `/api/orders` | Place an order |
| PUT | `/api/orders/{id}/status` | Change status |
| DELETE | `/api/orders/{id}` | Delete an order |

Placing an order runs in one transaction. It checks stock, lowers stock, saves the current price as `unitPrice`, and adds 1 loyalty point per dollar. If anything fails, nothing is saved.

Body for POST: `{ "customerId": 3, "items": [ { "gameId": 9, "platformId": 2, "quantity": 1 } ] }`

Body for status: `{ "status": "shipped" }` (pending, shipped, delivered or cancelled). Cancelling returns the stock and takes back the points.

## Reviews

| Method | URL | What it does |
| --- | --- | --- |
| GET | `/api/reviews` | All reviews, newest first |
| GET | `/api/reviews/{customerId}/{gameId}` | One review |
| POST | `/api/reviews` | Add a review (409 if one already exists) |
| PUT | `/api/reviews/{customerId}/{gameId}` | Change a review |
| DELETE | `/api/reviews/{customerId}/{gameId}` | Delete a review |

Example body for POST: `{ "customerId": 4, "gameId": 9, "rating": 5, "comment": "Loved it" }`

## Reports (read-only SQL queries)

| URL | What it shows |
| --- | --- |
| `/api/reports/best-sellers?limit=10` | Units sold and revenue per game and platform |
| `/api/reports/top-rated` | Average rating per game |
| `/api/reports/developer-ratings` | Average rating per developer |
| `/api/reports/low-stock?threshold=5` | Listings running low |
| `/api/reports/revenue-by-month` | Orders and revenue per month |
| `/api/reports/top-customers?limit=10` | Customers ranked by total spent |
| `/api/reports/reviewed-not-bought` | Reviews from customers who never bought the game |
| `/api/reports/order-summaries` | Every order with customer, item count and total |
| `/api/reports/sales-by-genre` | Units and revenue per genre |
