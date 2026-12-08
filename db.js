// =====================================================
// Database Connection Module
// Menggunakan mysql2 dengan connection pool & promises
// =====================================================

const mysql = require('mysql2/promise');
require('dotenv').config();

// Buat connection pool untuk performa yang lebih baik
// Mendukung kredensial lokal (.env) maupun cloud (Railway MYSQL_URL / MYSQLHOST / DATABASE_URL + SSL)
const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
const useSsl = process.env.DB_SSL === 'true' || (connectionUrl && /ssl/i.test(connectionUrl));

let poolConfig;
if (connectionUrl) {
  poolConfig = {
    uri: connectionUrl,
    waitForConnections: true,
    connectionLimit: 10,
    enableKeepAlive: true,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {})
  };
} else {
  poolConfig = {
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'db_desa_gunungwangi',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    enableKeepAlive: true,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {})
  };
}

const pool = mysql.createPool(poolConfig);

// Test koneksi saat module di-load
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    const dbLabel = process.env.DB_NAME || process.env.MYSQLDATABASE || '(via MYSQL_URL)';
    console.log('✅ Berhasil terhubung ke database MySQL:', dbLabel);
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Gagal terhubung ke database MySQL:', error.message);
    return false;
  }
}

module.exports = { pool, testConnection };
