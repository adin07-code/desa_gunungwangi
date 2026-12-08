// =====================================================
// Database Connection Module
// Menggunakan mysql2 dengan connection pool & promises
// =====================================================

const mysql = require('mysql2/promise');
require('dotenv').config();

// Buat connection pool untuk performa yang lebih baik
// Pool akan mengelola multiple koneksi secara otomatis
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT
});

// Test koneksi saat module di-load
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Berhasil terhubung ke database MySQL:', process.env.DB_NAME);
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Gagal terhubung ke database MySQL:', error.message);
    return false;
  }
}

module.exports = { pool, testConnection };
