// =====================================================
// Script Setup & Import Database Cloud (Idempotent)
// Mengimpor dump SQL bawaan (kompatibel MySQL 8 UTF8MB4)
// + menjalankan inisialisasi tabel & seed awal
// Jalankan sekali di database MySQL baru: npm run db:setup
// =====================================================

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const mysql = require('mysql2/promise');
require('dotenv').config();
const { ensurePortalSchema } = require('./portal-schema');

const ROOT = path.join(__dirname, '..');

function getConnectionConfig() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const useSsl = process.env.DB_SSL === 'true' || (connectionUrl && /ssl/i.test(connectionUrl));
  if (connectionUrl) {
    return {
      uri: connectionUrl,
      multipleStatements: true,
      charset: 'utf8mb4',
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
    charset: 'utf8mb4',
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {})
  };
}

function sanitizeDumpSql(sql, tableName, isSchema) {
  // MySQL 8 menolak insert string dengan CHARACTER SET 'binary' ke kolom JSON
  let out = sql.replace(/\/\*!40101 SET NAMES binary\*\//gi, 'SET NAMES utf8mb4');
  // Normalisasi nama kolom siak_gunungwangi (col_1..col_35 -> COL 1..COL 35) agar cocok dengan routes/api.js
  // serta perkecil varchar(512) -> varchar(255) agar 35 kolom utf8mb4 tidak melebihi batas 65.535 byte MySQL 8
  if (isSchema && tableName === 'siak_gunungwangi') {
    out = out.replace(/`col_(\d+)`/g, '`COL $1`').replace(/varchar\(512\)/gi, 'varchar(255)');
  }
  return out;
}

async function ensureAutoIncrementIds(conn, tables) {
  for (const tableName of tables) {
    const [cols] = await conn.query('SHOW COLUMNS FROM ?? LIKE ?', [tableName, 'id']);
    if (cols.length > 0 && /int/i.test(cols[0].Type) && !/auto_increment/i.test(cols[0].Extra || '')) {
      console.log(`🔑 Mengaktifkan PRIMARY KEY AUTO_INCREMENT pada ${tableName}.id...`);
      try {
        await conn.query('ALTER TABLE ?? MODIFY COLUMN `id` BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY', [tableName]);
      } catch (err) {
        // Jika PRIMARY KEY sudah ada, cukup aktifkan AUTO_INCREMENT
        await conn.query('ALTER TABLE ?? MODIFY COLUMN `id` BIGINT NOT NULL AUTO_INCREMENT', [tableName]);
      }
    }
  }
}

async function ensureSiakSchema(conn) {
  const [cols] = await conn.query('SHOW COLUMNS FROM `siak_gunungwangi`');
  const colNames = cols.map(c => c.Field);

  // Jika tabel terlanjur dibuat dengan col_1..col_35, rename ke COL 1..COL 35
  for (const col of cols) {
    const m = /^col_(\d+)$/.exec(col.Field);
    if (m) {
      await conn.query(
        'ALTER TABLE `siak_gunungwangi` CHANGE COLUMN ?? ?? VARCHAR(512) DEFAULT NULL',
        [col.Field, `COL ${m[1]}`]
      );
    }
  }

  // Pastikan kolom pin ada untuk login warga
  if (!colNames.includes('pin')) {
    console.log('🔑 Menambahkan kolom pin pada tabel siak_gunungwangi...');
    await conn.query('ALTER TABLE `siak_gunungwangi` ADD COLUMN `pin` VARCHAR(20) DEFAULT NULL');
  }
}

async function importDumpFiles() {
  const conn = await mysql.createConnection(getConnectionConfig());
  try {
    await conn.query('SET NAMES utf8mb4');
    const files = fs.readdirSync(ROOT);
    const schemaFiles = files.filter(f => /^gunungwangi\..+-schema\.sql$/.test(f)).sort();
    const importedTables = [];

    for (const schemaFile of schemaFiles) {
      const tableName = schemaFile.replace(/^gunungwangi\./, '').replace(/-schema\.sql$/, '');
      importedTables.push(tableName);
      const [existing] = await conn.query('SHOW TABLES LIKE ?', [tableName]);

      if (existing.length === 0) {
        console.log(`📦 Membuat tabel ${tableName} dari ${schemaFile}...`);
        const rawSchema = fs.readFileSync(path.join(ROOT, schemaFile), 'utf8');
        await conn.query(sanitizeDumpSql(rawSchema, tableName, true));
      } else {
        console.log(`⏭️  Tabel ${tableName} sudah ada, melewati pembuatan skema.`);
      }

      const dataFile = `gunungwangi.${tableName}.0000000010000.sql`;
      if (files.includes(dataFile)) {
        const [countRows] = await conn.query('SELECT COUNT(*) AS total FROM ??', [tableName]);
        if (countRows[0].total === 0) {
          console.log(`📥 Mengimpor data ${tableName} dari ${dataFile}...`);
          const rawData = fs.readFileSync(path.join(ROOT, dataFile), 'utf8');
          await conn.query(sanitizeDumpSql(rawData, tableName, false));
        } else {
          console.log(`⏭️  Tabel ${tableName} sudah berisi ${countRows[0].total} baris, melewati import data.`);
        }
      }
    }

    await ensureAutoIncrementIds(conn, importedTables.filter(t => t !== 'siak_gunungwangi'));
    if (importedTables.includes('siak_gunungwangi')) {
      await ensureSiakSchema(conn);
    }
  } finally {
    await conn.end();
  }
}

function runScript(scriptName) {
  console.log(`🔧 Menjalankan ${scriptName}...`);
  execFileSync(process.execPath, [path.join(ROOT, scriptName)], { stdio: 'inherit' });
}

async function main() {
  console.log('🚀 Memulai setup database cloud Desa Gunungwangi...');
  await importDumpFiles();
  runScript('init_db.js');
  runScript('seed_bansos.js');
  runScript('seed_musdes.js');
  console.log('🔧 Menjalankan migrasi & seed Portal Mobile Multi-Role...');
  await ensurePortalSchema();
  console.log('✅ Setup database selesai!');
  process.exit(0);
}

main().catch(err => {
  console.error('❌ Setup database gagal:', err);
  process.exit(1);
});
