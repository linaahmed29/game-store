package com.gamestore.game_store_api.controller;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// Read-only reports written as plain SQL (joins, GROUP BY, aggregates, subqueries).
// Cancelled orders never count as sales.
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final JdbcTemplate jdbc;

    public ReportController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // Best-selling games per platform by units sold
    @GetMapping("/best-sellers")
    public List<Map<String, Object>> bestSellers(@RequestParam(defaultValue = "10") int limit) {
        return jdbc.queryForList("""
                SELECT g.game_id, g.title, p.name AS platform,
                       SUM(oi.quantity) AS units_sold,
                       SUM(oi.quantity * oi.unit_price) AS revenue
                FROM ORDER_ITEM oi
                JOIN ORDERS o   ON o.order_id = oi.order_id
                JOIN GAME g     ON g.game_id = oi.game_id
                JOIN PLATFORM p ON p.platform_id = oi.platform_id
                WHERE o.status <> 'cancelled'
                GROUP BY g.game_id, g.title, p.platform_id, p.name
                ORDER BY units_sold DESC, revenue DESC
                LIMIT ?
                """, limit);
    }

    // Average rating per game
    @GetMapping("/top-rated")
    public List<Map<String, Object>> topRated() {
        return jdbc.queryForList("""
                SELECT g.game_id, g.title, d.name AS developer,
                       ROUND(AVG(r.rating), 2) AS avg_rating,
                       COUNT(*) AS review_count
                FROM REVIEW r
                JOIN GAME g      ON g.game_id = r.game_id
                JOIN DEVELOPER d ON d.developer_id = g.developer_id
                GROUP BY g.game_id, g.title, d.name
                ORDER BY avg_rating DESC, review_count DESC
                """);
    }

    // Average rating per developer, including developers with no reviews
    @GetMapping("/developer-ratings")
    public List<Map<String, Object>> developerRatings() {
        return jdbc.queryForList("""
                SELECT d.developer_id, d.name AS developer,
                       COUNT(DISTINCT g.game_id) AS games,
                       ROUND(AVG(r.rating), 2) AS avg_rating,
                       COUNT(r.rating) AS review_count
                FROM DEVELOPER d
                LEFT JOIN GAME g   ON g.developer_id = d.developer_id
                LEFT JOIN REVIEW r ON r.game_id = g.game_id
                GROUP BY d.developer_id, d.name
                ORDER BY avg_rating DESC, review_count DESC
                """);
    }

    // Listings at or below a stock threshold
    @GetMapping("/low-stock")
    public List<Map<String, Object>> lowStock(@RequestParam(defaultValue = "5") int threshold) {
        return jdbc.queryForList("""
                SELECT g.game_id, g.title, p.platform_id, p.name AS platform,
                       gp.stock_qty, gp.price
                FROM GAME_PLATFORM gp
                JOIN GAME g     ON g.game_id = gp.game_id
                JOIN PLATFORM p ON p.platform_id = gp.platform_id
                WHERE gp.stock_qty <= ?
                ORDER BY gp.stock_qty, g.title
                """, threshold);
    }

    // Orders and revenue per month
    @GetMapping("/revenue-by-month")
    public List<Map<String, Object>> revenueByMonth() {
        return jdbc.queryForList("""
                SELECT DATE_FORMAT(o.order_date, '%Y-%m') AS month,
                       COUNT(DISTINCT o.order_id) AS orders,
                       SUM(oi.quantity * oi.unit_price) AS revenue
                FROM ORDERS o
                JOIN ORDER_ITEM oi ON oi.order_id = o.order_id
                WHERE o.status <> 'cancelled'
                GROUP BY DATE_FORMAT(o.order_date, '%Y-%m')
                ORDER BY month
                """);
    }

    // Customers ranked by total spent, with their loyalty tier
    @GetMapping("/top-customers")
    public List<Map<String, Object>> topCustomers(@RequestParam(defaultValue = "10") int limit) {
        return jdbc.queryForList("""
                SELECT c.customer_id,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer,
                       COALESCE(l.tier, 'None') AS tier,
                       COUNT(DISTINCT o.order_id) AS orders,
                       SUM(oi.quantity * oi.unit_price) AS total_spent
                FROM CUSTOMER c
                JOIN ORDERS o      ON o.customer_id = c.customer_id
                JOIN ORDER_ITEM oi ON oi.order_id = o.order_id
                LEFT JOIN LOYALTY_ACCOUNT l ON l.customer_id = c.customer_id
                WHERE o.status <> 'cancelled'
                GROUP BY c.customer_id, c.first_name, c.last_name, l.tier
                ORDER BY total_spent DESC
                LIMIT ?
                """, limit);
    }

    // Reviews written by customers who never bought the game (NOT EXISTS subquery)
    @GetMapping("/reviewed-not-bought")
    public List<Map<String, Object>> reviewedNotBought() {
        return jdbc.queryForList("""
                SELECT c.customer_id,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer,
                       g.game_id, g.title, r.rating
                FROM REVIEW r
                JOIN CUSTOMER c ON c.customer_id = r.customer_id
                JOIN GAME g     ON g.game_id = r.game_id
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM ORDERS o
                    JOIN ORDER_ITEM oi ON oi.order_id = o.order_id
                    WHERE o.customer_id = r.customer_id
                      AND oi.game_id = r.game_id
                      AND o.status <> 'cancelled')
                ORDER BY customer
                """);
    }

    // Every order with customer name, item count and total
    @GetMapping("/order-summaries")
    public List<Map<String, Object>> orderSummaries() {
        return jdbc.queryForList("""
                SELECT o.order_id, o.customer_id,
                       CONCAT(c.first_name, ' ', c.last_name) AS customer,
                       DATE_FORMAT(o.order_date, '%Y-%m-%d %H:%i') AS order_date,
                       o.status,
                       COALESCE(SUM(oi.quantity), 0) AS items,
                       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS total
                FROM ORDERS o
                JOIN CUSTOMER c ON c.customer_id = o.customer_id
                LEFT JOIN ORDER_ITEM oi ON oi.order_id = o.order_id
                GROUP BY o.order_id, o.customer_id, c.first_name, c.last_name, o.order_date, o.status
                ORDER BY o.order_date DESC
                """);
    }

    // Units sold and revenue per genre
    @GetMapping("/sales-by-genre")
    public List<Map<String, Object>> salesByGenre() {
        return jdbc.queryForList("""
                SELECT g.genre,
                       SUM(oi.quantity) AS units_sold,
                       SUM(oi.quantity * oi.unit_price) AS revenue
                FROM ORDER_ITEM oi
                JOIN ORDERS o ON o.order_id = oi.order_id
                JOIN GAME g   ON g.game_id = oi.game_id
                WHERE o.status <> 'cancelled'
                GROUP BY g.genre
                ORDER BY revenue DESC
                """);
    }
}
