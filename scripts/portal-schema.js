// =====================================================
// Migrasi & Seeding Skema Portal Mobile Multi-Role
// Role: admin (Master), perangkat/operator, rw, rt, warga, warga_luar
// =====================================================

const bcrypt = require('bcryptjs');
const { pool } = require('../db');

let schemaReadyPromise = null;

function normalizeBirthDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';

  // Format YYYY-MM-DD (dari HTML <input type="date">)
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) {
    return `${m[3].padStart(2, '0')}${m[2].padStart(2, '0')}${m[1]}`;
  }

  // Format DD/MM/YYYY atau DD-MM-YYYY
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) {
    return `${m[1].padStart(2, '0')}${m[2].padStart(2, '0')}${m[3]}`;
  }

  // Format 8 digit DDMMYYYY
  const digits = s.replace(/\D/g, '');
  if (digits.length === 8) return digits;

  return '';
}

function matchBirthDate(input, stored) {
  const a = normalizeBirthDate(input);
  const b = normalizeBirthDate(stored);
  return Boolean(a && b && a === b);
}

async function runPortalSchemaMigration() {
  // 1. Pastikan tabel users ada & mendukung multi-role
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      nama VARCHAR(150) NOT NULL,
      role VARCHAR(30) NOT NULL DEFAULT 'warga',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [userCols] = await pool.query('SHOW COLUMNS FROM users');
  const colMap = Object.fromEntries(userCols.map(c => [c.Field, c.Type]));

  if (colMap.role && /^enum\(/i.test(colMap.role)) {
    await pool.query("ALTER TABLE users MODIFY COLUMN role VARCHAR(30) NOT NULL DEFAULT 'warga'");
  }

  const extraCols = [
    ['nik', 'VARCHAR(20) DEFAULT NULL'],
    ['tgl_lahir', 'VARCHAR(20) DEFAULT NULL'],
    ['rt', 'VARCHAR(10) DEFAULT NULL'],
    ['rw', 'VARCHAR(10) DEFAULT NULL'],
    ['dusun', 'VARCHAR(100) DEFAULT NULL'],
    ['asal_daerah', 'VARCHAR(200) DEFAULT NULL'],
    ['no_hp', 'VARCHAR(30) DEFAULT NULL']
  ];
  for (const [colName, colDef] of extraCols) {
    if (!colMap[colName]) {
      await pool.query(`ALTER TABLE users ADD COLUMN \`${colName}\` ${colDef}`);
    }
  }

  // 2. Pastikan tabel permohonan_pindah_masuk tersedia untuk Warga Luar Desa
  await pool.query(`
    CREATE TABLE IF NOT EXISTS permohonan_pindah_masuk (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      kode VARCHAR(25) UNIQUE NOT NULL,
      nik VARCHAR(20) NOT NULL,
      nama VARCHAR(150) NOT NULL,
      tgl_lahir VARCHAR(20) NOT NULL,
      no_hp VARCHAR(30) DEFAULT '',
      asal_daerah VARCHAR(255) NOT NULL,
      tujuan_rw VARCHAR(10) DEFAULT '001',
      tujuan_rt VARCHAR(10) DEFAULT '001',
      tujuan_dusun VARCHAR(100) DEFAULT '',
      no_skpwni VARCHAR(100) DEFAULT '',
      alasan TEXT,
      jumlah_pengikut INT DEFAULT 0,
      status VARCHAR(50) DEFAULT 'Menunggu Verifikasi RT/RW',
      catatan_petugas TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // 3. Seed akun multi-role bawaan jika belum ada (idempoten)
  const seedUsers = [
    {
      username: 'admin',
      rawPassword: process.env.ADMIN_PASSWORD || 'admin123',
      nama: 'Administrator Master Desa',
      role: 'admin',
      nik: null, tgl_lahir: null, rt: null, rw: null, dusun: 'Kantor Desa Gunungwangi', asal_daerah: null
    },
    {
      username: 'operator',
      rawPassword: process.env.OPERATOR_PASSWORD || 'operator123',
      nama: 'Operator Desa Gunungwangi',
      role: 'operator',
      nik: null, tgl_lahir: null, rt: null, rw: null, dusun: 'Kantor Desa Gunungwangi', asal_daerah: null
    },
    {
      username: 'perangkat',
      rawPassword: process.env.PERANGKAT_PASSWORD || 'perangkat123',
      nama: 'Ade Koswara (Kasi Pelayanan)',
      role: 'perangkat',
      nik: '3210040101850001', tgl_lahir: '01/01/1985', rt: null, rw: null, dusun: 'Kantor Desa Gunungwangi', asal_daerah: null
    },
    {
      username: 'rt010',
      rawPassword: '01/01/1980',
      nama: 'Hendra Wijaya (Ketua RT 010 / RW 005)',
      role: 'rt',
      nik: '3210040101800010', tgl_lahir: '01/01/1980', rt: '010', rw: '005', dusun: 'Blok Rabu', asal_daerah: null
    },
    {
      username: 'rw005',
      rawPassword: '01/01/1975',
      nama: 'H. Dedi Supriadi (Ketua RW 005)',
      role: 'rw',
      nik: '3210040101750005', tgl_lahir: '01/01/1975', rt: null, rw: '005', dusun: 'Blok Rabu', asal_daerah: null
    },
    {
      username: '3209010101950001',
      rawPassword: '01/01/1995',
      nama: 'Rizky Pratama (Calon Warga)',
      role: 'warga_luar',
      nik: '3209010101950001', tgl_lahir: '01/01/1995', rt: null, rw: null, dusun: null, asal_daerah: 'Kota Cirebon, Jawa Barat'
    }
  ];

  for (const u of seedUsers) {
    const [exists] = await pool.query('SELECT id FROM users WHERE username = ?', [u.username]);
    if (exists.length === 0) {
      const hash = await bcrypt.hash(u.rawPassword, 10);
      await pool.query(
        'INSERT INTO users (username, password, nama, role, nik, tgl_lahir, rt, rw, dusun, asal_daerah) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [u.username, hash, u.nama, u.role, u.nik, u.tgl_lahir, u.rt, u.rw, u.dusun, u.asal_daerah]
      );
    }
  }
}

function ensurePortalSchema() {
  if (!schemaReadyPromise) {
    schemaReadyPromise = runPortalSchemaMigration().catch(err => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

module.exports = {
  ensurePortalSchema,
  normalizeBirthDate,
  matchBirthDate
};
