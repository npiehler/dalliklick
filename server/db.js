const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
});

async function initDB() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        username    VARCHAR(50) NOT NULL UNIQUE,
        email       VARCHAR(255) NOT NULL UNIQUE,
        password    VARCHAR(255) NOT NULL,
        role        ENUM('player','admin') NOT NULL DEFAULT 'player',
        created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS images (
        id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id       INT UNSIGNED NOT NULL,
        filename      VARCHAR(255) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        width         INT UNSIGNED NOT NULL,
        height        INT UNSIGNED NOT NULL,
        size_bytes    INT UNSIGNED NOT NULL,
        created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_images_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_images_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS sequences (
        id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id       INT UNSIGNED NOT NULL,
        title         VARCHAR(255) NOT NULL,
        is_public     BOOLEAN NOT NULL DEFAULT FALSE,
        grid_size     ENUM('coarse','medium','fine') NOT NULL DEFAULT 'medium',
        reveal_mode   ENUM('auto','manual') NOT NULL DEFAULT 'auto',
        auto_speed_ms INT UNSIGNED NOT NULL DEFAULT 2000,
        game_mode     ENUM('unlimited','per_image','total') NOT NULL DEFAULT 'unlimited',
        countdown_s   INT UNSIGNED NOT NULL DEFAULT 60,
        created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_sequences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_sequences_user (user_id),
        INDEX idx_sequences_public (is_public)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS sequence_images (
        id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        sequence_id INT UNSIGNED NOT NULL,
        image_id    INT UNSIGNED NOT NULL,
        position    SMALLINT UNSIGNED NOT NULL,
        CONSTRAINT fk_si_sequence FOREIGN KEY (sequence_id) REFERENCES sequences(id) ON DELETE CASCADE,
        CONSTRAINT fk_si_image    FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE,
        UNIQUE KEY uq_si_seq_pos (sequence_id, position),
        INDEX idx_si_sequence (sequence_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('Database initialized');
  } finally {
    conn.release();
  }
}

module.exports = { pool, initDB };
