-- =====================================================================
-- Video Game Store Database - Phase III
-- Create tables and insert sample data (MariaDB / MySQL)
-- Author: Lina Ahmed
-- =====================================================================

CREATE DATABASE IF NOT EXISTS game_store
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE game_store;

-- Drop in reverse dependency order so the script can be re-run
DROP TABLE IF EXISTS REVIEW;
DROP TABLE IF EXISTS ORDER_ITEM;
DROP TABLE IF EXISTS ORDERS;
DROP TABLE IF EXISTS GAME_PLATFORM;
DROP TABLE IF EXISTS PLATFORM;
DROP TABLE IF EXISTS GAME;
DROP TABLE IF EXISTS DEVELOPER;
DROP TABLE IF EXISTS LOYALTY_ACCOUNT;
DROP TABLE IF EXISTS CUSTOMER;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

CREATE TABLE CUSTOMER (
  customer_id  INT AUTO_INCREMENT PRIMARY KEY,
  first_name   VARCHAR(50)  NOT NULL,
  last_name    VARCHAR(50)  NOT NULL,
  email        VARCHAR(100) NOT NULL UNIQUE,
  phone        VARCHAR(20),
  join_date    DATE         NOT NULL
) ENGINE=InnoDB;

-- One-to-one with CUSTOMER: customer_id is both PK and FK
CREATE TABLE LOYALTY_ACCOUNT (
  customer_id  INT PRIMARY KEY,
  tier         VARCHAR(10) NOT NULL DEFAULT 'Basic',
  points       INT         NOT NULL DEFAULT 0,
  member_since DATE        NOT NULL,
  CONSTRAINT chk_tier   CHECK (tier IN ('Basic', 'Plus', 'Premium')),
  CONSTRAINT chk_points CHECK (points >= 0),
  CONSTRAINT fk_loyalty_customer FOREIGN KEY (customer_id)
    REFERENCES CUSTOMER (customer_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE DEVELOPER (
  developer_id INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL UNIQUE,
  country      VARCHAR(50)  NOT NULL,
  founded_year INT
) ENGINE=InnoDB;

CREATE TABLE GAME (
  game_id      INT AUTO_INCREMENT PRIMARY KEY,
  developer_id INT          NOT NULL,
  title        VARCHAR(150) NOT NULL,
  genre        VARCHAR(50)  NOT NULL,
  release_date DATE         NOT NULL,
  esrb_rating  VARCHAR(5)   NOT NULL,
  CONSTRAINT chk_esrb CHECK (esrb_rating IN ('E', 'E10+', 'T', 'M')),
  CONSTRAINT fk_game_developer FOREIGN KEY (developer_id)
    REFERENCES DEVELOPER (developer_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE PLATFORM (
  platform_id  INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(50) NOT NULL UNIQUE,
  manufacturer VARCHAR(50) NOT NULL,
  release_year INT         NOT NULL
) ENGINE=InnoDB;

-- Many-to-many: GAME <-> PLATFORM (price and stock per platform)
CREATE TABLE GAME_PLATFORM (
  game_id     INT           NOT NULL,
  platform_id INT           NOT NULL,
  price       DECIMAL(6,2)  NOT NULL,
  stock_qty   INT           NOT NULL DEFAULT 0,
  PRIMARY KEY (game_id, platform_id),
  CONSTRAINT chk_gp_price CHECK (price >= 0),
  CONSTRAINT chk_gp_stock CHECK (stock_qty >= 0),
  CONSTRAINT fk_gp_game FOREIGN KEY (game_id)
    REFERENCES GAME (game_id) ON DELETE RESTRICT,
  CONSTRAINT fk_gp_platform FOREIGN KEY (platform_id)
    REFERENCES PLATFORM (platform_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE ORDERS (
  order_id    INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT         NOT NULL,
  order_date  DATETIME    NOT NULL,
  status      VARCHAR(10) NOT NULL DEFAULT 'pending',
  CONSTRAINT chk_status CHECK (status IN ('pending', 'shipped', 'delivered', 'cancelled')),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id)
    REFERENCES CUSTOMER (customer_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Many-to-many: ORDERS <-> GAME_PLATFORM (unit_price = price at time of sale)
CREATE TABLE ORDER_ITEM (
  order_id    INT          NOT NULL,
  game_id     INT          NOT NULL,
  platform_id INT          NOT NULL,
  quantity    INT          NOT NULL DEFAULT 1,
  unit_price  DECIMAL(6,2) NOT NULL,
  PRIMARY KEY (order_id, game_id, platform_id),
  CONSTRAINT chk_oi_qty   CHECK (quantity > 0),
  CONSTRAINT chk_oi_price CHECK (unit_price >= 0),
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id)
    REFERENCES ORDERS (order_id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_game_platform FOREIGN KEY (game_id, platform_id)
    REFERENCES GAME_PLATFORM (game_id, platform_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Many-to-many: CUSTOMER <-> GAME (one review per customer per game)
CREATE TABLE REVIEW (
  customer_id INT  NOT NULL,
  game_id     INT  NOT NULL,
  rating      INT  NOT NULL,
  comment     VARCHAR(500),
  review_date DATE NOT NULL,
  PRIMARY KEY (customer_id, game_id),
  CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_review_customer FOREIGN KEY (customer_id)
    REFERENCES CUSTOMER (customer_id) ON DELETE CASCADE,
  CONSTRAINT fk_review_game FOREIGN KEY (game_id)
    REFERENCES GAME (game_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Sample data
-- ---------------------------------------------------------------------

INSERT INTO CUSTOMER (customer_id, first_name, last_name, email, phone, join_date) VALUES
(1,  'Maya',   'Chen',     'maya.chen@example.com',     '617-555-0101', '2023-02-14'),
(2,  'Omar',   'Haddad',   'omar.haddad@example.com',   '617-555-0102', '2023-04-03'),
(3,  'Sofia',  'Rossi',    'sofia.rossi@example.com',   '617-555-0103', '2023-06-21'),
(4,  'Jamal',  'Carter',   'jamal.carter@example.com',  '617-555-0104', '2023-09-10'),
(5,  'Priya',  'Nair',     'priya.nair@example.com',    '617-555-0105', '2023-11-30'),
(6,  'Lucas',  'Silva',    'lucas.silva@example.com',   '617-555-0106', '2024-01-15'),
(7,  'Hannah', 'Weber',    'hannah.weber@example.com',  '617-555-0107', '2024-03-08'),
(8,  'Diego',  'Martinez', 'diego.martinez@example.com','617-555-0108', '2024-05-19'),
(9,  'Aisha',  'Bello',    'aisha.bello@example.com',   '617-555-0109', '2024-07-02'),
(10, 'Ethan',  'Brooks',   'ethan.brooks@example.com',  '617-555-0110', '2024-09-27'),
(11, 'Yuki',   'Tanaka',   'yuki.tanaka@example.com',   '617-555-0111', '2025-01-11'),
(12, 'Grace',  'Kim',      'grace.kim@example.com',     '617-555-0112', '2025-04-05');

-- Customers 11 and 12 have no loyalty account (participation is optional)
INSERT INTO LOYALTY_ACCOUNT (customer_id, tier, points, member_since) VALUES
(1,  'Premium', 2450, '2023-02-14'),
(2,  'Plus',    1320, '2023-05-01'),
(3,  'Plus',     980, '2023-06-21'),
(4,  'Basic',    310, '2023-09-10'),
(5,  'Premium', 1875, '2024-01-02'),
(6,  'Basic',    140, '2024-01-15'),
(7,  'Basic',     60, '2024-03-08'),
(8,  'Plus',     760, '2024-06-01'),
(9,  'Basic',    225, '2024-07-02'),
(10, 'Basic',     90, '2024-10-15');

INSERT INTO DEVELOPER (developer_id, name, country, founded_year) VALUES
(1,  'Nintendo EPD',        'Japan',          2015),
(2,  'FromSoftware',        'Japan',          1986),
(3,  'CD Projekt Red',      'Poland',         2002),
(4,  'Rockstar North',      'United Kingdom', 1988),
(5,  'Naughty Dog',         'United States',  1984),
(6,  'Santa Monica Studio', 'United States',  1999),
(7,  'Larian Studios',      'Belgium',        1996),
(8,  'Supergiant Games',    'United States',  2009),
(9,  'Mojang Studios',      'Sweden',         2009),
(10, 'Insomniac Games',     'United States',  1994),
(11, 'Capcom',              'Japan',          1979),
(12, 'ConcernedApe',        'United States',  2011);

INSERT INTO GAME (game_id, developer_id, title, genre, release_date, esrb_rating) VALUES
(1,  1,  'The Legend of Zelda: Tears of the Kingdom', 'Action-Adventure', '2023-05-12', 'E10+'),
(2,  1,  'Super Mario Odyssey',                       'Platformer',       '2017-10-27', 'E10+'),
(3,  2,  'Elden Ring',                                'Action RPG',       '2022-02-25', 'M'),
(4,  3,  'Cyberpunk 2077',                            'RPG',              '2020-12-10', 'M'),
(5,  3,  'The Witcher 3: Wild Hunt',                  'RPG',              '2015-05-19', 'M'),
(6,  4,  'Grand Theft Auto V',                        'Action-Adventure', '2013-09-17', 'M'),
(7,  5,  'The Last of Us Part I',                     'Action-Adventure', '2022-09-02', 'M'),
(8,  6,  'God of War Ragnarok',                       'Action-Adventure', '2022-11-09', 'M'),
(9,  7,  'Baldur''s Gate 3',                          'RPG',              '2023-08-03', 'M'),
(10, 8,  'Hades',                                     'Roguelike',        '2020-09-17', 'T'),
(11, 9,  'Minecraft',                                 'Sandbox',          '2011-11-18', 'E10+'),
(12, 10, 'Marvel''s Spider-Man 2',                    'Action-Adventure', '2023-10-20', 'T'),
(13, 11, 'Resident Evil 4',                           'Survival Horror',  '2023-03-24', 'M'),
(14, 12, 'Stardew Valley',                            'Simulation',       '2016-02-26', 'E10+'),
(15, 11, 'Monster Hunter Rise',                       'Action RPG',       '2021-03-26', 'T');

INSERT INTO PLATFORM (platform_id, name, manufacturer, release_year) VALUES
(1,  'Nintendo Switch',   'Nintendo',  2017),
(2,  'PlayStation 5',     'Sony',      2020),
(3,  'PlayStation 4',     'Sony',      2013),
(4,  'Xbox Series X|S',   'Microsoft', 2020),
(5,  'Xbox One',          'Microsoft', 2013),
(6,  'Steam Deck',        'Valve',     2022),
(7,  'Nintendo Switch 2', 'Nintendo',  2025),
(8,  'macOS',             'Apple',     2001),
(9,  'Windows PC',        'Microsoft', 1985),
(10, 'iOS',               'Apple',     2007),
(11, 'Android',           'Google',    2008);

INSERT INTO GAME_PLATFORM (game_id, platform_id, price, stock_qty) VALUES
(1,  1,  69.99, 25),
(1,  7,  79.99, 12),
(2,  1,  59.99, 18),
(3,  2,  59.99, 20),
(3,  3,  49.99,  4),
(3,  4,  59.99,  9),
(3,  9,  59.99, 40),
(4,  2,  49.99, 14),
(4,  4,  49.99,  7),
(4,  9,  49.99, 30),
(5,  1,  39.99, 10),
(5,  2,  39.99,  8),
(5,  9,  29.99, 50),
(6,  2,  29.99, 15),
(6,  3,  19.99,  3),
(6,  4,  29.99, 11),
(6,  5,  19.99,  2),
(7,  2,  69.99, 10),
(7,  9,  59.99, 22),
(8,  2,  69.99, 16),
(8,  3,  59.99,  5),
(9,  2,  69.99, 13),
(9,  4,  69.99,  6),
(9,  8,  59.99, 20),
(9,  9,  59.99, 45),
(10, 1,  24.99, 19),
(10, 2,  29.99,  0),
(10, 6,  24.99, 15),
(10, 9,  24.99, 60),
(11, 1,  29.99, 30),
(11, 9,  29.99, 80),
(11, 10,  6.99, 100),
(11, 11,  6.99, 100),
(12, 2,  69.99, 21),
(13, 2,  59.99,  9),
(13, 9,  39.99, 35),
(13, 10, 59.99, 100),
(14, 1,  14.99, 22),
(14, 8,  14.99, 40),
(14, 9,  14.99, 70),
(14, 10,  4.99, 100),
(15, 1,  39.99,  2),
(15, 2,  49.99,  6);

INSERT INTO ORDERS (order_id, customer_id, order_date, status) VALUES
(1,  1,  '2025-03-02 10:15:00', 'delivered'),
(2,  2,  '2025-03-18 14:40:00', 'delivered'),
(3,  3,  '2025-04-05 09:05:00', 'delivered'),
(4,  4,  '2025-05-22 18:30:00', 'delivered'),
(5,  5,  '2025-06-30 12:00:00', 'delivered'),
(6,  1,  '2025-08-14 20:10:00', 'delivered'),
(7,  6,  '2025-09-09 16:25:00', 'delivered'),
(8,  7,  '2025-10-27 11:45:00', 'cancelled'),
(9,  8,  '2025-11-28 07:55:00', 'delivered'),
(10, 9,  '2026-01-07 13:20:00', 'delivered'),
(11, 10, '2026-02-19 19:00:00', 'delivered'),
(12, 2,  '2026-04-11 15:35:00', 'shipped'),
(13, 11, '2026-06-03 10:50:00', 'shipped'),
(14, 3,  '2026-11-27 08:15:00', 'pending'),
(15, 12, '2026-12-10 17:40:00', 'pending');

-- unit_price lower than today's GAME_PLATFORM.price = bought on sale
INSERT INTO ORDER_ITEM (order_id, game_id, platform_id, quantity, unit_price) VALUES
(1,  1,  1, 1, 69.99),
(1,  14, 1, 1, 14.99),
(2,  3,  2, 1, 59.99),
(3,  9,  9, 1, 59.99),
(3,  10, 9, 1, 24.99),
(4,  6,  2, 2, 29.99),
(5,  11, 1, 1, 29.99),
(5,  2,  1, 1, 59.99),
(6,  12, 2, 1, 69.99),
(6,  8,  2, 1, 59.99),
(7,  4,  2, 1, 39.99),
(8,  13, 2, 1, 59.99),
(9,  3,  9, 1, 39.99),
(9,  5,  9, 2, 19.99),
(10, 14, 1, 1, 14.99),
(10, 10, 1, 1, 24.99),
(11, 7,  2, 1, 69.99),
(12, 9,  2, 1, 69.99),
(12, 15, 2, 1, 49.99),
(13, 1,  7, 1, 79.99),
(13, 2,  1, 1, 59.99),
(14, 11, 9, 3, 29.99),
(15, 13, 9, 1, 39.99),
(15, 5,  1, 1, 39.99);

-- Customer 7 reviews Resident Evil 4 but their order was cancelled
-- (useful for a "reviewed but never bought" query)
INSERT INTO REVIEW (customer_id, game_id, rating, comment, review_date) VALUES
(1,  1,  5, 'Best open world I have played. Building vehicles never gets old.', '2025-03-20'),
(1,  14, 4, 'Relaxing and perfect for winding down after work.',               '2025-04-02'),
(1,  12, 4, 'Swinging around the city feels amazing. Story is a bit short.',    '2025-08-30'),
(2,  3,  5, 'Hard but fair. Worth every death.',                                '2025-04-10'),
(2,  9,  5, 'Every choice matters. Already on my second playthrough.',          '2026-05-01'),
(3,  9,  5, 'Incredible writing and characters.',                               '2025-05-01'),
(3,  10, 4, 'Fast, stylish runs. Great soundtrack.',                            '2025-05-03'),
(4,  6,  3, 'Fun online with friends, but the story feels dated now.',          '2025-06-15'),
(5,  11, 5, 'We play it together as a family every weekend.',                   '2025-07-20'),
(5,  2,  4, 'Charming and creative, a little easy.',                            '2025-07-25'),
(6,  4,  4, 'Much better after the patches. Night City looks great.',           '2025-10-01'),
(7,  13, 4, 'Watched a friend play it and loved the remake.',                   '2025-11-02'),
(8,  3,  5, 'The open world makes the difficulty feel fair.',                   '2025-12-20'),
(8,  5,  5, 'Still one of the best RPGs ever made.',                            '2026-01-05'),
(9,  14, 5, 'Cozy farming, I lost a whole weekend to it.',                      '2026-01-20'),
(10, 7,  4, 'Emotional story. Some slow stretches in the middle.',             '2026-03-01');

-- ---------------------------------------------------------------------
-- Check: record count per table
-- ---------------------------------------------------------------------
SELECT 'CUSTOMER' AS table_name, COUNT(*) AS records FROM CUSTOMER
UNION ALL SELECT 'LOYALTY_ACCOUNT', COUNT(*) FROM LOYALTY_ACCOUNT
UNION ALL SELECT 'DEVELOPER',       COUNT(*) FROM DEVELOPER
UNION ALL SELECT 'GAME',            COUNT(*) FROM GAME
UNION ALL SELECT 'PLATFORM',        COUNT(*) FROM PLATFORM
UNION ALL SELECT 'GAME_PLATFORM',   COUNT(*) FROM GAME_PLATFORM
UNION ALL SELECT 'ORDERS',          COUNT(*) FROM ORDERS
UNION ALL SELECT 'ORDER_ITEM',      COUNT(*) FROM ORDER_ITEM
UNION ALL SELECT 'REVIEW',          COUNT(*) FROM REVIEW;
