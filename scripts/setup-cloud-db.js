// =====================================================
// Script Setup & Import Database Cloud (Idempotent)
// Mengimpor dump SQL bawaan + menjalankan inisialisasi tabel
// Jalankan sekali di database MySQL baru: npm run db:setup
// =====================================================

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const mysql = require('mysql2/promise');
require('dotenv').config();

const ROOT = path.join(__dirname, '..');

function getConnectionConfig() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const useSsl = process.env.DB_SSL === 'true' || (connectionUrl && /ssl/i.test(connectionUrl));
  if (connectionUrl) {
    return {
      uri: connectionUrl,
      multipleStatements: true,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {})
    };
  }
  return {
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'db_desa_gunungwangi',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    multipleStatements: true,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {})
  };
}

async function importDumpFiles() {
  const conn = await mysql.createConnection(getConnectionConfig());
  try {
    const files = fs.readdirSync(ROOT);
    const schemaFiles = files.filter(f => /^gunungwangi\..+-schema\.sql$/.test(f)).sort();

    for (const schemaFile of schemaFiles) {
      const tableName = schemaFile.replace(/^gunungwangi\./, '').replace(/-schema\.sql$/, '');
      const [existing] = await conn.query('SHOW TABLES LIKE ?', [tableName]);

      if (existing.length === 0) {
        console.log(`📦 Membuat tabel ${tableName} dari ${schemaFile}...`);
        const schemaSql = fs.readFileSync(path.join(ROOT, schemaFile), 'utf8');
        await conn.query(schemaSql);
      } else {
        console.log(`⏭️  Tabel ${tableName} sudah ada, melewati pembuatan skema.`);
      }

      const dataFile = `gunungwangi.${tableName}.0000000010000.sql`;
      if (files.includes(dataFile)) {
        const [countRows] = await conn.query('SELECT COUNT(*) AS total FROM ??', [tableName]);
        if (countRows[0].total === 0) {
          console.log(`📥 Mengimpor data ${tableName} dari ${dataFile}...`);
          const dataSql = fs.readFileSync(path.join(ROOT, dataFile), 'utf8');
          await conn.query(dataSql);
        } else {
          console.log(`⏭️  Tabel ${tableName} sudah berisi ${countRows[0].total} baris, melewati import data.`);
        }
      }
    }
  } finally {
    await conn.end();
  }
}

async function main() {
  console.log('🚀 Memulai setup database cloud Desa Gunungwangi...');
  await importDumpFiles();

  console.log('🔧 Menjalankan init_db.js (tabel tambahan & akun default)...');
  execFileSync(process.execPath, [path.join(ROOT, 'init_db.js')], { stdio: 'inherit' });

  console.log('✅ Setup database selesai!');
}

main().catch(err => {
  console.error('❌ Setup database gagal:', err);
  process.exit(1);
});
