const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const excel = require('exceljs');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { requireAuth, requireAdmin, requireOperatorOrAdmin, requireRoles } = require('../middleware/auth');
const { ensurePortalSchema, matchBirthDate, normalizeBirthDate } = require('../scripts/portal-schema');

const { dummyBerita, dummySurat, dummyPengaduan, dummyAgenda, dummyLembaga, dummyAPBDes, dummyNotifikasi, dummyHukum, dummyInfo, dummyLapak, dummyArsip, dummyGaleri, dummyPembangunan } = require('../data/dummy');
const dummyAdmin = { username: 'admin', password: process.env.ADMIN_PASSWORD || 'admin123', nama: 'Administrator Desa' };

const multer = require('multer');
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../public/images/berita'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'berita-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Hanya file gambar (JPG/PNG) yang diperbolehkan!'), false);
  }
};
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB Limit
  fileFilter: fileFilter
});

const idColumnTypeCache = {};
async function isNumericIdColumn(tableName) {
  if (idColumnTypeCache[tableName] !== undefined) return idColumnTypeCache[tableName];
  const [cols] = await pool.query('SHOW COLUMNS FROM ?? LIKE ?', [tableName, 'id']);
  const isNumeric = cols.length > 0 && /int/i.test(cols[0].Type);
  idColumnTypeCache[tableName] = isNumeric;
  return isNumeric;
}

function formatPrefixedId(id, prefix) {
  const str = String(id);
  return str.startsWith(`${prefix}--`) ? str : `${prefix}--${str}`;
}

function parsePrefixedNumericId(rawId, prefix) {
  const match = String(rawId || '').trim().match(new RegExp(`^(?:${prefix}--)?(\\d+)$`, 'i'));
  return match ? Number(match[1]) : null;
}

// API Permohonan Surat (Database)
router.get('/surat', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM permohonan_surat ORDER BY tanggal DESC, id DESC LIMIT 50');
    const formatted = rows.map(r => ({
      ...r,
      id: formatPrefixedId(r.id, 'SRT'),
      tanggal: new Date(r.tanggal).toISOString().split('T')[0]
    }));
    res.json({ status: 'success', data: formatted });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal mengambil riwayat surat' });
  }
});

router.post('/surat', async (req, res) => {
  const { jenis, pemohon, nik, keperluan } = req.body;
  if (!jenis || !pemohon || !nik) return res.status(400).json({ status: 'error', message: 'Data tidak lengkap' });
  if (!/^\d{16}$/.test(String(nik))) return res.status(400).json({ status: 'error', message: 'NIK harus 16 digit angka.' });
  if (String(pemohon).length > 100 || String(keperluan || '').length > 500) return res.status(400).json({ status: 'error', message: 'Isian terlalu panjang.' });
  try {
    const dateStr = new Date().toISOString().split('T')[0];
    const numericId = await isNumericIdColumn('permohonan_surat');
    let newId;
    if (numericId) {
      const [result] = await pool.query(
        'INSERT INTO permohonan_surat (jenis, pemohon, nik, keperluan, tanggal, status) VALUES (?, ?, ?, ?, ?, ?)',
        [jenis, pemohon, nik, keperluan || '', dateStr, 'Menunggu']
      );
      newId = formatPrefixedId(result.insertId, 'SRT');
    } else {
      const [last] = await pool.query(
        "SELECT MAX(CAST(SUBSTRING(id, 6) AS UNSIGNED)) AS maxNum FROM permohonan_surat WHERE id LIKE 'SRT--%'"
      );
      const nextNum = (last[0] && last[0].maxNum ? Number(last[0].maxNum) : 0) + 1;
      newId = `SRT--${nextNum}`;
      await pool.query(
        'INSERT INTO permohonan_surat (id, jenis, pemohon, nik, keperluan, tanggal, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [newId, jenis, pemohon, nik, keperluan || '', dateStr, 'Menunggu']
      );
    }
    res.json({ status: 'success', message: 'Pengajuan surat berhasil dikirim!', data: { id: newId } });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal menyimpan pengajuan surat' }); }
});

// API Pengaduan
router.get('/pengaduan', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM pengaduan ORDER BY tanggal DESC, id DESC LIMIT 50');
    const formatted = rows.map(r => ({
      ...r,
      id: formatPrefixedId(r.id, 'PGD'),
      tanggal: new Date(r.tanggal).toISOString().split('T')[0]
    }));
    res.json({ status: 'success', data: formatted });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar pengaduan' }); }
});

router.get('/pengaduan/:id', async (req, res) => {
  try {
    const numericId = await isNumericIdColumn('pengaduan');
    let queryId = req.params.id;
    if (numericId) {
      queryId = parsePrefixedNumericId(req.params.id, 'PGD');
      if (queryId === null) return res.status(404).json({ status: 'error', message: 'Pengaduan tidak ditemukan.' });
    }
    const [rows] = await pool.query('SELECT * FROM pengaduan WHERE id = ?', [queryId]);
    if (rows.length === 0) return res.status(404).json({ status: 'error', message: 'Pengaduan tidak ditemukan.' });
    const p = rows[0];
    p.id = formatPrefixedId(p.id, 'PGD');
    p.tanggal = new Date(p.tanggal).toISOString().split('T')[0];
    res.json({ status: 'success', data: p });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal mengambil detail pengaduan' }); }
});

router.post('/pengaduan', async (req, res) => {
  const { nama, subjek, isi, kategori } = req.body;
  if (!nama || !subjek || !isi) return res.status(400).json({ status: 'error', message: 'Data tidak lengkap' });
  try {
    const dateStr = new Date().toISOString().split('T')[0];
    const numericId = await isNumericIdColumn('pengaduan');
    let newId;
    if (numericId) {
      const [result] = await pool.query(
        'INSERT INTO pengaduan (nama, subjek, isi, kategori, tanggal, status, balasan) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [nama, subjek, isi, kategori || 'Umum', dateStr, 'Dikirim', '']
      );
      newId = formatPrefixedId(result.insertId, 'PGD');
    } else {
      const [last] = await pool.query(
        "SELECT MAX(CAST(SUBSTRING(id, 6) AS UNSIGNED)) AS maxNum FROM pengaduan WHERE id LIKE 'PGD--%'"
      );
      const nextNum = (last[0] && last[0].maxNum ? Number(last[0].maxNum) : 0) + 1;
      newId = `PGD--${nextNum}`;
      await pool.query(
        'INSERT INTO pengaduan (id, nama, subjek, isi, kategori, tanggal, status, balasan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [newId, nama, subjek, isi, kategori || 'Umum', dateStr, 'Dikirim', '']
      );
    }
    res.json({ status: 'success', message: 'Pengaduan berhasil dikirim!', data: { id: newId } });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal menyimpan pengaduan' }); }
});

router.get('/track', async (req, res) => {
  const { kode } = req.query;
  if (!kode) return res.json({ status: 'error', message: 'Kode resi tidak diberikan.' });
  const k = kode.toUpperCase();
  try {
    if (k.startsWith('SRT')) {
      const numericId = await isNumericIdColumn('permohonan_surat');
      let queryId = k;
      if (numericId) {
        queryId = parsePrefixedNumericId(k, 'SRT');
        if (queryId === null) return res.json({ status: 'not_found', message: 'Nomor resi tidak ditemukan di sistem.' });
      }
      const [rows] = await pool.query('SELECT * FROM permohonan_surat WHERE id = ?', [queryId]);
      if (rows.length > 0) {
        const d = rows[0]; const dateStr = new Date(d.tanggal).toISOString().split('T')[0];
        return res.json({ status: 'success', data: { tipe: d.jenis, pemohon: d.pemohon, tanggal: dateStr, status: d.status, history: [ { waktu: `${dateStr} 08:00`, pesan: 'Permohonan berhasil disubmit' }, { waktu: `${dateStr} 08:01`, pesan: `Status saat ini: ${d.status}` } ] } });
      }
    }
    res.json({ status: 'not_found', message: 'Nomor resi tidak ditemukan di sistem.' });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal melacak resi' }); }
});

router.get('/test-db', async (req, res) => {
  try { const [rows] = await pool.query('SELECT 1 + 1 AS result'); res.json({ status: 'success', message: `Koneksi ke database "${process.env.DB_NAME}" berhasil!`, data: rows[0] }); }
  catch (error) { res.status(500).json({ status: 'error', message: 'Gagal terhubung ke database', error: error.message }); }
});

router.get('/tables', async (req, res) => {
  try { const [rows] = await pool.query('SHOW TABLES'); const tables = rows.map(row => Object.values(row)[0]); res.json({ status: 'success', database: process.env.DB_NAME, total_tables: tables.length, tables }); }
  catch (error) { res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar tabel', error: error.message }); }
});

router.get('/tables/:tableName', async (req, res) => {
  try { const { tableName } = req.params; const [columns] = await pool.query('DESCRIBE ??', [tableName]); const [countResult] = await pool.query('SELECT COUNT(*) AS total FROM ??', [tableName]); res.json({ status: 'success', table: tableName, total_rows: countResult[0].total, columns }); }
  catch (error) { res.status(500).json({ status: 'error', message: 'Gagal mengambil struktur tabel', error: error.message }); }
});

router.get('/penduduk', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; const limit = parseInt(req.query.limit) || 20; const offset = (page - 1) * limit;
    const search = req.query.search || ''; const jk = req.query.jk || ''; const agama = req.query.agama || ''; const status = req.query.status || '';
    let whereClause = "WHERE `COL 1` NOT LIKE '%NIK%'"; const params = [];
    if (search) { whereClause += " AND (`COL 2` LIKE ? OR `COL 1` LIKE ?)"; params.push(`%${search}%`, `%${search}%`); }
    if (jk) { whereClause += " AND `COL 3` = ?"; params.push(jk); }
    if (agama) { whereClause += " AND `COL 7` = ?"; params.push(agama); }
    if (status) { whereClause += " AND `COL 8` = ?"; params.push(status); }

    const [countResult] = await pool.query(`SELECT COUNT(*) AS total FROM siak_gunungwangi ${whereClause}`, params);
    const totalRows = countResult[0].total; const totalPages = Math.ceil(totalRows / limit);
    const dataQuery = `SELECT \`COL 1\` AS nik, \`COL 2\` AS nama, \`COL 3\` AS jk, \`COL 4\` AS tempat_lahir, \`COL 5\` AS tgl_lahir, \`COL 7\` AS agama, \`COL 8\` AS status, \`COL 9\` AS shdk, \`COL 11\` AS pendidikan, \`COL 12\` AS pekerjaan, \`COL 13\` AS nama_ibu, \`COL 14\` AS nama_ayah, \`COL 15\` AS no_kk, \`COL 17\` AS alamat, \`COL 24\` AS rw, \`COL 25\` AS rt FROM siak_gunungwangi ${whereClause} LIMIT ? OFFSET ?`;
    let [rows] = await pool.query(dataQuery, [...params, limit, offset]);

    const isStaff = req.session && req.session.user && (req.session.user.role === 'admin' || req.session.user.role === 'operator');
    if (!isStaff) { rows = rows.map(row => { if (row.nik && row.nik.length === 16) { row.nik = row.nik.substring(0, 6) + '******' + row.nik.substring(12); } return row; }); }

    res.json({ status: 'success', data: rows, pagination: { current_page: page, total_pages: totalPages, total_rows: totalRows, per_page: limit, showing_from: offset + 1, showing_to: Math.min(offset + limit, totalRows) } });
  } catch (error) {
    console.error("Error Detail:", error);
    
    // Tambahkan baris ini sementara untuk debugging
    res.status(500).json({ 
        pesan: "Gagal memuat data", 
        error_code: error.code,
        error_message: error.message 
    });
  }
});

router.get('/penduduk/export', async (req, res) => {
  try {
    const hf = "WHERE `COL 1` NOT LIKE '%NIK%'";
    const dataQuery = `SELECT \`COL 1\` AS nik, \`COL 2\` AS nama, \`COL 3\` AS jk, \`COL 4\` AS tempat_lahir, \`COL 5\` AS tgl_lahir, \`COL 7\` AS agama, \`COL 8\` AS status, \`COL 9\` AS shdk, \`COL 11\` AS pendidikan, \`COL 12\` AS pekerjaan, \`COL 13\` AS nama_ibu, \`COL 14\` AS nama_ayah, \`COL 15\` AS no_kk, \`COL 17\` AS alamat, \`COL 24\` AS rw, \`COL 25\` AS rt FROM siak_gunungwangi ${hf}`;
    let [rows] = await pool.query(dataQuery);

    const isStaff = req.session && req.session.user && (req.session.user.role === 'admin' || req.session.user.role === 'operator');
    if (!isStaff) {
      rows = rows.map(row => {
        const maskedRow = {
          nik: row.nik, nama: row.nama, jk: row.jk, tempat_lahir: row.tempat_lahir,
          tgl_lahir: row.tgl_lahir, agama: row.agama, status: row.status, shdk: row.shdk,
          pendidikan: row.pendidikan, pekerjaan: row.pekerjaan, nama_ibu: row.nama_ibu,
          nama_ayah: row.nama_ayah, no_kk: row.no_kk, alamat: row.alamat, rt: row.rt, rw: row.rw
        };
        if (maskedRow.nik && maskedRow.nik.length === 16) {
          maskedRow.nik = maskedRow.nik.substring(0, 6) + '******' + maskedRow.nik.substring(12);
        }
        if (maskedRow.no_kk && maskedRow.no_kk.length >= 10) {
          maskedRow.no_kk = maskedRow.no_kk.substring(0, 4) + '********' + maskedRow.no_kk.substring(maskedRow.no_kk.length - 4);
        }
        return maskedRow;
      });
    }

    const workbook = new excel.Workbook();
    const worksheet = workbook.addWorksheet('Data Penduduk');

    worksheet.columns = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'NIK', key: 'nik', width: 20 },
      { header: 'Nama Lengkap', key: 'nama', width: 30 },
      { header: 'L/P', key: 'jk', width: 10 },
      { header: 'Tempat Lahir', key: 'tempat_lahir', width: 20 },
      { header: 'Tanggal Lahir', key: 'tgl_lahir', width: 15 },
      { header: 'Agama', key: 'agama', width: 15 },
      { header: 'Status Perkawinan', key: 'status', width: 20 },
      { header: 'SHDK', key: 'shdk', width: 20 },
      { header: 'Pendidikan', key: 'pendidikan', width: 25 },
      { header: 'Pekerjaan', key: 'pekerjaan', width: 25 },
      { header: 'Nama Ibu', key: 'nama_ibu', width: 25 },
      { header: 'Nama Ayah', key: 'nama_ayah', width: 25 },
      { header: 'No KK', key: 'no_kk', width: 20 },
      { header: 'Alamat', key: 'alamat', width: 35 },
      { header: 'RT', key: 'rt', width: 8 },
      { header: 'RW', key: 'rw', width: 8 }
    ];

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD3D3D3' } };

    rows.forEach((r, index) => {
      worksheet.addRow({
        no: index + 1,
        nik: r.nik, nama: r.nama, jk: r.jk, tempat_lahir: r.tempat_lahir,
        tgl_lahir: r.tgl_lahir, agama: r.agama, status: r.status, shdk: r.shdk,
        pendidikan: r.pendidikan, pekerjaan: r.pekerjaan, nama_ibu: r.nama_ibu,
        nama_ayah: r.nama_ayah, no_kk: r.no_kk, alamat: r.alamat, rt: r.rt, rw: r.rw
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Data_Penduduk_Gunungwangi.xlsx"');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Content-Length', buffer.length);

    res.send(buffer);
  } catch (error) {
    console.error('Error exporting penduduk:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengekspor data penduduk' });
  }
});

router.get('/penduduk/export/csv', async (req, res) => {
  try {
    const hf = "WHERE `COL 1` NOT LIKE '%NIK%'";
    const dataQuery = `SELECT \`COL 1\` AS nik, \`COL 2\` AS nama, \`COL 3\` AS jk, \`COL 4\` AS tempat_lahir, \`COL 5\` AS tgl_lahir, \`COL 7\` AS agama, \`COL 8\` AS status, \`COL 9\` AS shdk, \`COL 11\` AS pendidikan, \`COL 12\` AS pekerjaan, \`COL 13\` AS nama_ibu, \`COL 14\` AS nama_ayah, \`COL 15\` AS no_kk, \`COL 17\` AS alamat, \`COL 24\` AS rw, \`COL 25\` AS rt FROM siak_gunungwangi ${hf}`;
    let [rows] = await pool.query(dataQuery);

    const isStaff = req.session && req.session.user && (req.session.user.role === 'admin' || req.session.user.role === 'operator');
    if (!isStaff) {
      rows = rows.map(row => {
        const maskedRow = {
          nik: row.nik, nama: row.nama, jk: row.jk, tempat_lahir: row.tempat_lahir,
          tgl_lahir: row.tgl_lahir, agama: row.agama, status: row.status, shdk: row.shdk,
          pendidikan: row.pendidikan, pekerjaan: row.pekerjaan, nama_ibu: row.nama_ibu,
          nama_ayah: row.nama_ayah, no_kk: row.no_kk, alamat: row.alamat, rt: row.rt, rw: row.rw
        };
        if (maskedRow.nik && maskedRow.nik.length === 16) {
          maskedRow.nik = maskedRow.nik.substring(0, 6) + '******' + maskedRow.nik.substring(12);
        }
        if (maskedRow.no_kk && maskedRow.no_kk.length >= 10) {
          maskedRow.no_kk = maskedRow.no_kk.substring(0, 4) + '********' + maskedRow.no_kk.substring(maskedRow.no_kk.length - 4);
        }
        return maskedRow;
      });
    }

    const workbook = new excel.Workbook();
    const worksheet = workbook.addWorksheet('Data Penduduk');

    worksheet.columns = [
      { header: 'No', key: 'no' },
      { header: 'NIK', key: 'nik' },
      { header: 'Nama Lengkap', key: 'nama' },
      { header: 'L/P', key: 'jk' },
      { header: 'Tempat Lahir', key: 'tempat_lahir' },
      { header: 'Tanggal Lahir', key: 'tgl_lahir' },
      { header: 'Agama', key: 'agama' },
      { header: 'Status Perkawinan', key: 'status' },
      { header: 'SHDK', key: 'shdk' },
      { header: 'Pendidikan', key: 'pendidikan' },
      { header: 'Pekerjaan', key: 'pekerjaan' },
      { header: 'Nama Ibu', key: 'nama_ibu' },
      { header: 'Nama Ayah', key: 'nama_ayah' },
      { header: 'No KK', key: 'no_kk' },
      { header: 'Alamat', key: 'alamat' },
      { header: 'RT', key: 'rt' },
      { header: 'RW', key: 'rw' }
    ];

    rows.forEach((r, index) => {
      worksheet.addRow({
        no: index + 1,
        nik: r.nik, nama: r.nama, jk: r.jk, tempat_lahir: r.tempat_lahir,
        tgl_lahir: r.tgl_lahir, agama: r.agama, status: r.status, shdk: r.shdk,
        pendidikan: r.pendidikan, pekerjaan: r.pekerjaan, nama_ibu: r.nama_ibu,
        nama_ayah: r.nama_ayah, no_kk: r.no_kk, alamat: r.alamat, rt: r.rt, rw: r.rw
      });
    });

    const csvBuffer = await workbook.csv.writeBuffer({ formatterOptions: { delimiter: ';' } });
    const bom = Buffer.from('\uFEFF', 'utf8');
    const fullBuffer = Buffer.concat([bom, csvBuffer]);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Data_Penduduk_Gunungwangi.csv"');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Content-Length', fullBuffer.length);

    res.send(fullBuffer);
  } catch (error) {
    console.error('Error exporting penduduk (CSV):', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengekspor data penduduk ke CSV' });
  }
});

router.get('/penduduk/stats', async (req, res) => {
  try {
    const hf = "WHERE `COL 1` NOT LIKE '%NIK%'";
    const [totalResult] = await pool.query(`SELECT COUNT(*) AS total FROM siak_gunungwangi ${hf}`);
    const [jkResult] = await pool.query(`SELECT \`COL 3\` AS jenis_kelamin, COUNT(*) AS jumlah FROM siak_gunungwangi ${hf} GROUP BY \`COL 3\``);
    const [agamaResult] = await pool.query(`SELECT \`COL 7\` AS agama, COUNT(*) AS jumlah FROM siak_gunungwangi ${hf} GROUP BY \`COL 7\` ORDER BY jumlah DESC`);
    const [statusResult] = await pool.query(`SELECT \`COL 8\` AS status, COUNT(*) AS jumlah FROM siak_gunungwangi ${hf} GROUP BY \`COL 8\` ORDER BY jumlah DESC`);
    const [pekerjaanResult] = await pool.query(`SELECT \`COL 12\` AS pekerjaan, COUNT(*) AS jumlah FROM siak_gunungwangi ${hf} GROUP BY \`COL 12\` ORDER BY jumlah DESC LIMIT 10`);
    const [rtRwResult] = await pool.query(`SELECT \`COL 25\` AS rt, \`COL 24\` AS rw, COUNT(*) AS jumlah FROM siak_gunungwangi ${hf} GROUP BY \`COL 25\`, \`COL 24\` ORDER BY \`COL 24\`, \`COL 25\``);
    const [shdkResult] = await pool.query(`SELECT \`COL 9\` AS shdk, COUNT(*) AS jumlah FROM siak_gunungwangi ${hf} GROUP BY \`COL 9\``);
    const [pendidikanResult] = await pool.query(`SELECT \`COL 11\` AS pendidikan, COUNT(*) AS jumlah FROM siak_gunungwangi ${hf} GROUP BY \`COL 11\` ORDER BY jumlah DESC`);
    res.json({ status: 'success', total_penduduk: totalResult[0].total, jenis_kelamin: jkResult, agama: agamaResult, status_perkawinan: statusResult, pekerjaan: pekerjaanResult, rt_rw: rtRwResult, shdk: shdkResult, pendidikan: pendidikanResult });
  } catch (err) {
    res.status(500).json({ 
        status: "error", 
        message: "Gagal mengambil statistik penduduk",
        db_error: err.message // Tambahkan baris ini agar sistem database "buka suara"
    });
  }
});

router.post('/penduduk', requireOperatorOrAdmin, async (req, res) => {
  try {
    const d = req.body; if (!d.nik || !d.nama) return res.status(400).json({ status: 'error', message: 'NIK dan Nama wajib diisi.' });
    await pool.query(`INSERT INTO siak_gunungwangi (\`COL 1\`, \`COL 2\`, \`COL 3\`, \`COL 4\`, \`COL 5\`, \`COL 7\`, \`COL 8\`, \`COL 9\`, \`COL 11\`, \`COL 12\`, \`COL 13\`, \`COL 14\`, \`COL 15\`, \`COL 17\`, \`COL 24\`, \`COL 25\`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [d.nik, d.nama, d.jk||'', d.tempat_lahir||'', d.tgl_lahir||'', d.agama||'', d.status||'', d.shdk||'', d.pendidikan||'', d.pekerjaan||'', d.nama_ibu||'', d.nama_ayah||'', d.no_kk||'', d.alamat||'', d.rw||'', d.rt||'']);
    res.json({ status: 'success', message: 'Data penduduk berhasil ditambahkan.' });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal menambahkan data' }); }
});

router.put('/penduduk/:nik', requireOperatorOrAdmin, async (req, res) => {
  try {
    const d = req.body;
    const [result] = await pool.query(`UPDATE siak_gunungwangi SET \`COL 2\`=?, \`COL 3\`=?, \`COL 4\`=?, \`COL 5\`=?, \`COL 7\`=?, \`COL 8\`=?, \`COL 9\`=?, \`COL 11\`=?, \`COL 12\`=?, \`COL 13\`=?, \`COL 14\`=?, \`COL 15\`=?, \`COL 17\`=?, \`COL 24\`=?, \`COL 25\`=? WHERE \`COL 1\`=?`, [d.nama, d.jk||'', d.tempat_lahir||'', d.tgl_lahir||'', d.agama||'', d.status||'', d.shdk||'', d.pendidikan||'', d.pekerjaan||'', d.nama_ibu||'', d.nama_ayah||'', d.no_kk||'', d.alamat||'', d.rw||'', d.rt||'', req.params.nik]);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Data tidak ditemukan.' });
    res.json({ status: 'success', message: 'Data berhasil diperbarui.' });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal memperbarui data' }); }
});

router.delete('/penduduk/:nik', requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM siak_gunungwangi WHERE COL 1 = ?', [req.params.nik]);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Data tidak ditemukan.' });
    res.json({ status: 'success', message: 'Data berhasil dihapus.' });
  } catch (error) { res.status(500).json({ status: 'error', message: 'Gagal menghapus data' }); }
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  message: { status: 'error', message: 'Terlalu banyak percobaan login.' }
});

router.post('/login', loginLimiter, async (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '').trim();
  if (!username) return res.status(400).json({ status: 'error', message: 'Username/NIK diperlukan' });

  try {
    await ensurePortalSchema();

    // 1. Cek tabel users (Master Admin, Perangkat, Operator, RT, RW, Warga Luar) — cocokkan username ATAU nik
    const [accountRows] = await pool.query('SELECT * FROM users WHERE username = ? OR nik = ? LIMIT 1', [username, username]);
    if (accountRows.length > 0) {
      const user = accountRows[0];
      const passMatch = await bcrypt.compare(password, user.password);
      const dobMatch = user.tgl_lahir ? matchBirthDate(password, user.tgl_lahir) : false;
      if (passMatch || dobMatch) {
        req.session.user = {
          id: user.id,
          username: user.username,
          nama: user.nama,
          role: user.role,
          nik: user.nik || null,
          tgl_lahir: user.tgl_lahir || null,
          rt: user.rt || null,
          rw: user.rw || null,
          dusun: user.dusun || null,
          asal_daerah: user.asal_daerah || null
        };
        return res.json({ status: 'success', message: `Login ${user.role} berhasil!`, user: req.session.user });
      }
      const hint = user.tgl_lahir
        ? 'Password / Tanggal Lahir salah. Gunakan format DD/MM/YYYY (contoh: 01/01/1980).'
        : 'Password salah.';
      return res.status(401).json({ status: 'error', message: hint });
    }

    // 2. Cek tabel warga asli desa (siak_gunungwangi) — Login dengan NIK + Tanggal Lahir (COL 5)
    const [wargaRows] = await pool.query(
      'SELECT `COL 1` AS nik, `COL 2` AS nama, `COL 3` AS jk, `COL 4` AS tmpt_lhr, `COL 5` AS tgl_lhr, `COL 9` AS shdk, `COL 12` AS pekerjaan, `COL 15` AS no_kk, `COL 17` AS alamat, `COL 24` AS rw, `COL 25` AS rt, pin FROM siak_gunungwangi WHERE `COL 1` = ? LIMIT 1',
      [username]
    );
    if (wargaRows.length > 0) {
      const warga = wargaRows[0];
      const dobOk = matchBirthDate(password, warga.tgl_lhr);
      const pinOk = warga.pin ? password === warga.pin : false;
      if (dobOk || pinOk) {
        req.session.user = {
          username: warga.nik,
          nik: warga.nik,
          nama: warga.nama,
          role: 'warga',
          jk: warga.jk || null,
          tmpt_lhr: warga.tmpt_lhr || null,
          tgl_lahir: warga.tgl_lhr || null,
          shdk: warga.shdk || null,
          pekerjaan: warga.pekerjaan || null,
          no_kk: warga.no_kk || null,
          alamat: warga.alamat || null,
          rw: warga.rw || null,
          rt: warga.rt || null
        };
        return res.json({ status: 'success', message: `Selamat datang, ${warga.nama}!`, user: req.session.user });
      }
      return res.status(401).json({
        status: 'error',
        message: 'Tanggal lahir tidak sesuai dengan data SIAK Desa. Gunakan format DD/MM/YYYY (contoh: 15/07/1989).'
      });
    }

    return res.status(401).json({ status: 'error', message: 'User/NIK tidak ditemukan. Jika Anda warga luar desa, silakan daftar pada tab Warga Luar (Pindah Masuk).' });
  } catch (error) { 
    console.error(error);
    return res.status(500).json({ status: 'error', message: 'Kesalahan saat proses login.' }); 
  }
});

router.post('/logout', (req, res) => { req.session.destroy(); res.json({ status: 'success', message: 'Logout berhasil.' }); });
router.get('/auth/status', (req, res) => { res.json({ loggedIn: !!(req.session && req.session.user), user: req.session?.user || null }); });

router.post('/change-password', requireAdmin, async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 5) return res.status(400).json({ status: 'error', message: 'Password baru minimal 5 karakter.' });

  try {
    const [rows] = await pool.query('SELECT password FROM users WHERE username = ?', [req.session.user.username]);
    if (rows.length === 0) return res.status(404).json({ status: 'error', message: 'User tidak ditemukan.' });

    const isValid = await bcrypt.compare(oldPassword, rows[0].password);
    if (!isValid) return res.status(400).json({ status: 'error', message: 'Password lama tidak sesuai.' });

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = ? WHERE username = ?', [newHash, req.session.user.username]);
    
    res.json({ status: 'success', message: 'Password berhasil diubah!' });
  } catch (err) { 
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Gagal menyimpan password' }); 
  }
});

router.get('/berita', async (req, res) => {
  try {
    const kategori = req.query.kategori || '';
    let query = 'SELECT * FROM berita ORDER BY id DESC';
    let params = [];
    if (kategori) {
      query = 'SELECT * FROM berita WHERE kategori = ? ORDER BY id DESC';
      params = [kategori];
    }
    const [rows] = await pool.query(query, params);
    res.json({ status: 'success', data: rows });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Gagal mengambil data berita' });
  }
});

router.get('/berita/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM berita WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ status: 'error', message: 'Berita tidak ditemukan.' });
    // Update views counter
    await pool.query('UPDATE berita SET views = views + 1 WHERE id = ?', [req.params.id]);
    rows[0].views += 1;
    res.json({ status: 'success', data: rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Gagal mengambil detail berita' });
  }
});

router.post('/berita/upload', requireAdmin, upload.single('gambar'), (req, res) => {
  if (!req.file) return res.status(400).json({ status: 'error', message: 'Tidak ada file yang diunggah' });
  const fileUrl = '/images/berita/' + req.file.filename;
  res.json({ status: 'success', url: fileUrl });
});

router.post('/berita', requireAdmin, async (req, res) => {
  try {
    const d = req.body;
    const kategori = d.kategori || 'Berita Desa';
    const gambar = d.gambar || 'images/hero-bg.png';
    const tanggal = new Date().toISOString().split('T')[0];
    const penulis = 'Admin';
    
    const [result] = await pool.query(
      'INSERT INTO berita (judul, kategori, konten, gambar, tanggal, penulis, views) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [d.judul, kategori, d.konten, gambar, tanggal, penulis, 0]
    );
    
    res.json({ status: 'success', message: 'Berita berhasil ditambahkan.', data: { id: result.insertId, judul: d.judul } });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Gagal menambah berita' });
  }
});

router.put('/berita/:id', requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM berita WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ status: 'error', message: 'Berita tidak ditemukan.' });
    
    const d = req.body;
    const updates = [];
    const params = [];
    if (d.judul) { updates.push('judul = ?'); params.push(d.judul); }
    if (d.kategori) { updates.push('kategori = ?'); params.push(d.kategori); }
    if (d.konten) { updates.push('konten = ?'); params.push(d.konten); }
    if (d.gambar) { updates.push('gambar = ?'); params.push(d.gambar); }
    
    if (updates.length > 0) {
      params.push(req.params.id);
      await pool.query(`UPDATE berita SET ${updates.join(', ')} WHERE id = ?`, params);
    }
    
    res.json({ status: 'success', message: 'Berita berhasil diperbarui.' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Gagal memperbarui berita' });
  }
});

router.delete('/berita/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM berita WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Berita tidak ditemukan.' });
    res.json({ status: 'success', message: 'Berita berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Gagal menghapus berita' });
  }
});

router.get('/agenda', (req, res) => res.json({ status: 'success', data: dummyAgenda }));
router.get('/lembaga', (req, res) => res.json({ status: 'success', data: dummyLembaga }));
router.get('/lembaga/:key', (req, res) => { const l = dummyLembaga[req.params.key]; if (!l) return res.status(404).json({ status: 'error', message: 'Lembaga tidak ditemukan.' }); res.json({ status: 'success', data: l }); });
router.get('/apbdes', (req, res) => res.json({ status: 'success', data: dummyAPBDes }));
router.get('/notifikasi', (req, res) => res.json({ status: 'success', data: dummyNotifikasi }));
router.get('/hukum', (req, res) => res.json({ status: 'success', data: dummyHukum }));
router.get('/info', (req, res) => res.json({ status: 'success', data: dummyInfo }));

router.get('/arsip', (req, res) => res.json({ status: 'success', data: dummyArsip }));
router.get('/galeri', (req, res) => res.json({ status: 'success', data: dummyGaleri }));
router.get('/pembangunan', (req, res) => res.json({ status: 'success', data: dummyPembangunan }));

// =====================================================
// API BUMDes (Database)
// =====================================================
router.get('/bumdes', async (req, res) => {
  try {
    // Get profil BUMDes
    const [profil] = await pool.query('SELECT * FROM bumdes_profil LIMIT 1');
    if (profil.length === 0) return res.json({ status: 'success', data: null });

    const bumdes = profil[0];
    // Parse misi dari JSON string
    try { bumdes.misi = JSON.parse(bumdes.misi); } catch(e) { bumdes.misi = []; }
    // Format tanggal
    if (bumdes.tanggal_pendirian) bumdes.tanggal_pendirian = new Date(bumdes.tanggal_pendirian).toISOString().split('T')[0];

    // Get pengurus
    const [pengurus] = await pool.query('SELECT * FROM bumdes_pengurus WHERE bumdes_id = ? ORDER BY id', [bumdes.id]);
    bumdes.pengurus = pengurus;

    // Get unit usaha
    const [unitUsaha] = await pool.query('SELECT * FROM bumdes_unit_usaha WHERE bumdes_id = ? ORDER BY id', [bumdes.id]);
    bumdes.unit_usaha = unitUsaha;

    res.json({ status: 'success', data: bumdes });
  } catch (error) {
    console.error('Error fetching bumdes:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil data BUMDes' });
  }
});

router.get('/bumdes/dokumen', async (req, res) => {
  try {
    const [dokumen] = await pool.query(`
      SELECT d.*, p.nama AS bumdes_nama 
      FROM bumdes_dokumen d 
      JOIN bumdes_profil p ON d.bumdes_id = p.id 
      ORDER BY d.tanggal_upload DESC
    `);
    const formatted = dokumen.map(d => ({
      ...d,
      tanggal_upload: d.tanggal_upload ? new Date(d.tanggal_upload).toISOString().split('T')[0] : null,
      download_url: `/bumdes-files/${encodeURIComponent(d.file_path)}`
    }));
    res.json({ status: 'success', data: formatted });
  } catch (error) {
    console.error('Error fetching bumdes dokumen:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil dokumen BUMDes' });
  }
});

router.get('/bumdes/dokumen/:id/download', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT file_path, nama FROM bumdes_dokumen WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ status: 'error', message: 'Dokumen tidak ditemukan.' });
    res.redirect(`/bumdes-files/${encodeURIComponent(rows[0].file_path)}`);
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal mengunduh dokumen' });
  }
});

// =====================================================
// API Bank Sampah (Database)
// =====================================================

// GET - Statistik Bank Sampah
router.get('/bank-sampah/stats', async (req, res) => {
  try {
    const [totalNasabah] = await pool.query('SELECT COUNT(*) AS total FROM bank_sampah_nasabah WHERE status = "Aktif"');
    const [totalSampah] = await pool.query('SELECT COALESCE(SUM(berat_kg), 0) AS total_kg FROM bank_sampah_transaksi WHERE jenis_transaksi = "setor"');
    const [totalNilai] = await pool.query('SELECT COALESCE(SUM(total_rp), 0) AS total_rp FROM bank_sampah_transaksi WHERE jenis_transaksi = "setor"');
    const [totalTransaksi] = await pool.query('SELECT COUNT(*) AS total FROM bank_sampah_transaksi');

    // Per kategori
    const [perKategori] = await pool.query(`
      SELECT k.nama_kategori, k.icon, k.warna, 
             COALESCE(SUM(t.berat_kg), 0) AS total_kg, 
             COALESCE(SUM(t.total_rp), 0) AS total_rp,
             COUNT(t.id) AS jumlah_transaksi
      FROM bank_sampah_kategori k
      LEFT JOIN bank_sampah_transaksi t ON k.id = t.kategori_id AND t.jenis_transaksi = 'setor'
      GROUP BY k.id, k.nama_kategori, k.icon, k.warna
      ORDER BY total_kg DESC
    `);

    // Per bulan (6 bulan terakhir)
    const [perBulan] = await pool.query(`
      SELECT DATE_FORMAT(tanggal, '%Y-%m') AS bulan,
             COALESCE(SUM(berat_kg), 0) AS total_kg,
             COALESCE(SUM(total_rp), 0) AS total_rp,
             COUNT(*) AS jumlah_transaksi
      FROM bank_sampah_transaksi
      WHERE tanggal >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH) AND jenis_transaksi = 'setor'
      GROUP BY DATE_FORMAT(tanggal, '%Y-%m')
      ORDER BY bulan ASC
    `);

    // Top 5 nasabah
    const [topNasabah] = await pool.query(`
      SELECT n.nama, n.saldo_kg, n.saldo_rp, n.alamat
      FROM bank_sampah_nasabah n
      WHERE n.status = 'Aktif'
      ORDER BY n.saldo_kg DESC
      LIMIT 5
    `);

    res.json({
      status: 'success',
      data: {
        total_nasabah: totalNasabah[0].total,
        total_sampah_kg: parseFloat(totalSampah[0].total_kg),
        total_nilai_rp: parseInt(totalNilai[0].total_rp),
        total_transaksi: totalTransaksi[0].total,
        per_kategori: perKategori,
        per_bulan: perBulan,
        top_nasabah: topNasabah
      }
    });
  } catch (error) {
    console.error('Error fetching bank sampah stats:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil statistik bank sampah' });
  }
});

// GET - Daftar Nasabah
router.get('/bank-sampah/nasabah', async (req, res) => {
  try {
    const search = req.query.search || '';
    let whereClause = 'WHERE 1=1';
    const params = [];
    if (search) { whereClause += ' AND (nama LIKE ? OR alamat LIKE ? OR no_hp LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }

    const [rows] = await pool.query(`SELECT * FROM bank_sampah_nasabah ${whereClause} ORDER BY nama ASC`, params);
    const formatted = rows.map(r => ({
      ...r,
      saldo_kg: parseFloat(r.saldo_kg),
      tanggal_daftar: r.tanggal_daftar ? new Date(r.tanggal_daftar).toISOString().split('T')[0] : null
    }));
    res.json({ status: 'success', data: formatted });
  } catch (error) {
    console.error('Error fetching nasabah:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar nasabah' });
  }
});

// POST - Daftar Nasabah Baru
router.post('/bank-sampah/nasabah', requireOperatorOrAdmin, async (req, res) => {
  const { nama, alamat, rt, rw, no_hp } = req.body;
  if (!nama) return res.status(400).json({ status: 'error', message: 'Nama nasabah wajib diisi.' });
  try {
    const today = new Date().toISOString().split('T')[0];
    const [result] = await pool.query(
      'INSERT INTO bank_sampah_nasabah (nama, alamat, rt, rw, no_hp, tanggal_daftar) VALUES (?, ?, ?, ?, ?, ?)',
      [nama, alamat || '', rt || '', rw || '', no_hp || '', today]
    );
    res.json({ status: 'success', message: 'Nasabah berhasil didaftarkan!', data: { id: result.insertId } });
  } catch (error) {
    console.error('Error adding nasabah:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mendaftarkan nasabah' });
  }
});

// GET - Daftar Kategori Sampah
router.get('/bank-sampah/kategori', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM bank_sampah_kategori ORDER BY nama_kategori ASC');
    res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Error fetching kategori:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar kategori' });
  }
});

// POST - Tambah Kategori (Admin Only)
router.post('/bank-sampah/kategori', requireAdmin, async (req, res) => {
  const { nama_kategori, satuan, harga_per_kg, deskripsi, icon, warna } = req.body;
  if (!nama_kategori || !harga_per_kg) return res.status(400).json({ status: 'error', message: 'Nama kategori dan harga wajib diisi.' });
  try {
    const [result] = await pool.query(
      'INSERT INTO bank_sampah_kategori (nama_kategori, satuan, harga_per_kg, deskripsi, icon, warna) VALUES (?, ?, ?, ?, ?, ?)',
      [nama_kategori, satuan || 'kg', harga_per_kg, deskripsi || '', icon || 'ti-recycle', warna || '#10b981']
    );
    res.json({ status: 'success', message: 'Kategori berhasil ditambahkan!', data: { id: result.insertId } });
  } catch (error) {
    console.error('Error adding kategori:', error);
    res.status(500).json({ status: 'error', message: 'Gagal menambahkan kategori' });
  }
});

// POST - Catat Transaksi Setor/Tarik
router.post('/bank-sampah/transaksi', requireOperatorOrAdmin, async (req, res) => {
  const { nasabah_id, kategori_id, jenis_transaksi, berat_kg, catatan } = req.body;
  if (!nasabah_id || !kategori_id || !berat_kg) return res.status(400).json({ status: 'error', message: 'Nasabah, kategori, dan berat wajib diisi.' });

  const jenis = jenis_transaksi || 'setor';
  const berat = parseFloat(berat_kg);
  if (isNaN(berat) || berat <= 0) return res.status(400).json({ status: 'error', message: 'Berat harus angka positif.' });

  try {
    // Get harga per kg dari kategori
    const [kat] = await pool.query('SELECT harga_per_kg FROM bank_sampah_kategori WHERE id = ?', [kategori_id]);
    if (kat.length === 0) return res.status(404).json({ status: 'error', message: 'Kategori tidak ditemukan.' });

    const harga = kat[0].harga_per_kg;
    const totalRp = Math.round(berat * harga);
    const today = new Date().toISOString().split('T')[0];

    // Insert transaksi
    const [result] = await pool.query(
      'INSERT INTO bank_sampah_transaksi (nasabah_id, kategori_id, jenis_transaksi, berat_kg, total_rp, catatan, tanggal, petugas) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nasabah_id, kategori_id, jenis, berat, totalRp, catatan || '', today, 'Admin']
    );

    // Update saldo nasabah
    if (jenis === 'setor') {
      await pool.query('UPDATE bank_sampah_nasabah SET saldo_kg = saldo_kg + ?, saldo_rp = saldo_rp + ? WHERE id = ?', [berat, totalRp, nasabah_id]);
    } else {
      await pool.query('UPDATE bank_sampah_nasabah SET saldo_kg = GREATEST(saldo_kg - ?, 0), saldo_rp = GREATEST(saldo_rp - ?, 0) WHERE id = ?', [berat, totalRp, nasabah_id]);
    }

    res.json({
      status: 'success',
      message: `Transaksi ${jenis} berhasil dicatat!`,
      data: { id: result.insertId, berat_kg: berat, total_rp: totalRp }
    });
  } catch (error) {
    console.error('Error adding transaksi:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mencatat transaksi' });
  }
});

// GET - Riwayat Transaksi
router.get('/bank-sampah/transaksi', async (req, res) => {
  try {
    const nasabahId = req.query.nasabah_id || '';
    const limit = parseInt(req.query.limit) || 50;

    let whereClause = 'WHERE 1=1';
    const params = [];
    if (nasabahId) { whereClause += ' AND t.nasabah_id = ?'; params.push(nasabahId); }

    const [rows] = await pool.query(`
      SELECT t.*, n.nama AS nasabah_nama, k.nama_kategori, k.icon, k.warna
      FROM bank_sampah_transaksi t
      JOIN bank_sampah_nasabah n ON t.nasabah_id = n.id
      JOIN bank_sampah_kategori k ON t.kategori_id = k.id
      ${whereClause}
      ORDER BY t.tanggal DESC, t.id DESC
      LIMIT ?
    `, [...params, limit]);

    const formatted = rows.map(r => ({
      ...r,
      berat_kg: parseFloat(r.berat_kg),
      tanggal: r.tanggal ? new Date(r.tanggal).toISOString().split('T')[0] : null
    }));

    res.json({ status: 'success', data: formatted });
  } catch (error) {
    console.error('Error fetching transaksi:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil riwayat transaksi' });
  }
});

// GET - Data UMKM Lapak
router.get('/lapak', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM umkm_lapak ORDER BY nama_pemilik ASC');
    res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Error fetching UMKM lapak:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil data UMKM' });
  }
});

// =====================================================
// API Bantuan Sosial (Bansos)
// =====================================================

// GET - Daftar Program Bansos
router.get('/bansos/programs', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, 
             COUNT(b.id) AS total_penerima,
             SUM(CASE WHEN b.status_penyaluran = 'Sudah Disalurkan' THEN 1 ELSE 0 END) AS sudah_disalurkan
      FROM bansos_program p
      LEFT JOIN bansos_penerima b ON p.id = b.program_id
      GROUP BY p.id
      ORDER BY p.id
    `);
    res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Error fetching bansos programs:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil data program bansos' });
  }
});

// GET - Statistik Bansos
router.get('/bansos/stats', async (req, res) => {
  try {
    // Total penerima unik (by NIK)
    const [totalUnik] = await pool.query('SELECT COUNT(DISTINCT nik) AS total FROM bansos_penerima');
    
    // Total penerima per program
    const [perProgram] = await pool.query(`
      SELECT p.singkatan, p.nama_program, p.warna, p.icon,
             COUNT(b.id) AS total_penerima,
             SUM(CASE WHEN b.status_penyaluran = 'Sudah Disalurkan' THEN 1 ELSE 0 END) AS sudah_disalurkan,
             SUM(CASE WHEN b.status_penyaluran = 'Belum Disalurkan' THEN 1 ELSE 0 END) AS belum_disalurkan
      FROM bansos_program p
      LEFT JOIN bansos_penerima b ON p.id = b.program_id
      GROUP BY p.id, p.singkatan, p.nama_program, p.warna, p.icon
      ORDER BY total_penerima DESC
    `);

    // Total seluruh record penyaluran
    const [totalAll] = await pool.query('SELECT COUNT(*) AS total FROM bansos_penerima');
    const [totalSalur] = await pool.query("SELECT COUNT(*) AS total FROM bansos_penerima WHERE status_penyaluran = 'Sudah Disalurkan'");

    // Distribusi per RW
    const [perRW] = await pool.query(`
      SELECT rw, COUNT(DISTINCT nik) AS total_penerima
      FROM bansos_penerima
      WHERE rw != '' AND rw IS NOT NULL
      GROUP BY rw
      ORDER BY rw
    `);

    res.json({
      status: 'success',
      data: {
        total_penerima_unik: totalUnik[0].total,
        total_penyaluran: totalAll[0].total,
        total_sudah_disalurkan: totalSalur[0].total,
        persen_penyaluran: totalAll[0].total > 0 
          ? Math.round((totalSalur[0].total / totalAll[0].total) * 100) 
          : 0,
        per_program: perProgram,
        per_rw: perRW
      }
    });
  } catch (error) {
    console.error('Error fetching bansos stats:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil statistik bansos' });
  }
});

// GET - Cek Penerima Bansos by NIK
const cekBansosLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { status: 'error', message: 'Terlalu banyak permintaan. Coba lagi beberapa menit lagi.' }
});

router.get('/bansos/cek', cekBansosLimiter, async (req, res) => {
  const { nik } = req.query;
  if (!nik || nik.length < 10) {
    return res.status(400).json({ status: 'error', message: 'NIK harus minimal 10 digit.' });
  }

  try {
    const [rows] = await pool.query(`
      SELECT b.*, p.nama_program, p.singkatan, p.besaran, p.periode AS periode_program, 
             p.sumber_dana, p.icon, p.warna, p.status AS status_program
      FROM bansos_penerima b
      JOIN bansos_program p ON b.program_id = p.id
      WHERE b.nik = ?
      ORDER BY p.id
    `, [nik]);

    if (rows.length === 0) {
      return res.json({ 
        status: 'not_found', 
        message: 'NIK tidak terdaftar sebagai penerima bantuan sosial di Desa Gunungwangi.',
        nik: nik 
      });
    }

    // Format tanggal
    const formatted = rows.map(r => ({
      ...r,
      tanggal_penyaluran: r.tanggal_penyaluran 
        ? new Date(r.tanggal_penyaluran).toISOString().split('T')[0] 
        : null
    }));

    // Mask NIK for privacy (show only first 6 + last 4)
    const maskedNik = nik.substring(0, 6) + '******' + nik.substring(nik.length - 4);

    res.json({ 
      status: 'success', 
      data: {
        nik: maskedNik,
        nama: formatted[0].nama,
        alamat: formatted[0].alamat,
        rt: formatted[0].rt,
        rw: formatted[0].rw,
        total_program: formatted.length,
        programs: formatted
      }
    });
  } catch (error) {
    console.error('Error cek bansos:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengecek data bansos' });
  }
});

// GET - Daftar Penerima Bansos (Admin)
router.get('/bansos/penerima', async (req, res) => {
  try {
    const programId = req.query.program_id || '';
    const search = req.query.search || '';
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (programId) { whereClause += ' AND b.program_id = ?'; params.push(programId); }
    if (search) { whereClause += ' AND (b.nama LIKE ? OR b.nik LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const [rows] = await pool.query(`
      SELECT b.*, p.singkatan, p.nama_program
      FROM bansos_penerima b
      JOIN bansos_program p ON b.program_id = p.id
      ${whereClause}
      ORDER BY b.nama ASC
    `, params);

    const formatted = rows.map(r => ({
      ...r,
      tanggal_penyaluran: r.tanggal_penyaluran ? new Date(r.tanggal_penyaluran).toISOString().split('T')[0] : null
    }));

    res.json({ status: 'success', data: formatted });
  } catch (error) {
    console.error('Error fetching bansos penerima:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil data penerima' });
  }
});

// POST - Tambah Penerima Bansos (Admin)
router.post('/bansos/penerima', requireAdmin, async (req, res) => {
  const { program_id, nik, nama, alamat, rt, rw, status_penyaluran, tanggal_penyaluran, periode } = req.body;
  if (!program_id || !nik || !nama) {
    return res.status(400).json({ status: 'error', message: 'Program, NIK, dan Nama wajib diisi.' });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO bansos_penerima (program_id, nik, nama, alamat, rt, rw, status_penyaluran, tanggal_penyaluran, tahun_anggaran, periode) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [program_id, nik, nama, alamat || '', rt || '', rw || '', status_penyaluran || 'Belum Disalurkan', tanggal_penyaluran || null, 2026, periode || '']
    );
    res.json({ status: 'success', message: 'Penerima bansos berhasil ditambahkan.', data: { id: result.insertId } });
  } catch (error) {
    console.error('Error adding bansos penerima:', error);
    res.status(500).json({ status: 'error', message: 'Gagal menambahkan penerima' });
  }
});

// PUT - Update Status Penyaluran (Admin)
router.put('/bansos/penerima/:id', requireAdmin, async (req, res) => {
  try {
    const { status_penyaluran, tanggal_penyaluran } = req.body;
    const updates = [];
    const params = [];
    if (status_penyaluran) { updates.push('status_penyaluran = ?'); params.push(status_penyaluran); }
    if (tanggal_penyaluran) { updates.push('tanggal_penyaluran = ?'); params.push(tanggal_penyaluran); }
    
    if (updates.length === 0) return res.status(400).json({ status: 'error', message: 'Tidak ada data yang diubah.' });
    
    params.push(req.params.id);
    const [result] = await pool.query(`UPDATE bansos_penerima SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Data tidak ditemukan.' });
    
    res.json({ status: 'success', message: 'Status penyaluran berhasil diperbarui.' });
  } catch (error) {
    console.error('Error updating bansos:', error);
    res.status(500).json({ status: 'error', message: 'Gagal memperbarui data' });
  }
});

// DELETE - Hapus Penerima (Admin)
router.delete('/bansos/penerima/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM bansos_penerima WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Data tidak ditemukan.' });
    res.json({ status: 'success', message: 'Data penerima berhasil dihapus.' });
  } catch (error) {
    console.error('Error deleting bansos penerima:', error);
    res.status(500).json({ status: 'error', message: 'Gagal menghapus data' });
  }
});

// =====================================================
// API Musyawarah Desa (Musdes) Online
// =====================================================

// GET - Daftar Topik Musyawarah
router.get('/musdes', async (req, res) => {
  try {
    const kategori = req.query.kategori || '';
    const status = req.query.status || '';
    const search = req.query.search || '';

    let whereClause = 'WHERE 1=1';
    const params = [];
    if (kategori) { whereClause += ' AND t.kategori = ?'; params.push(kategori); }
    if (status) { whereClause += ' AND t.status = ?'; params.push(status); }
    if (search) { whereClause += ' AND (t.judul LIKE ? OR t.deskripsi LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const [rows] = await pool.query(`
      SELECT t.*, 
             COUNT(DISTINCT k.id) AS total_komentar,
             COUNT(DISTINCT p.id) AS total_polling
      FROM musdes_topik t
      LEFT JOIN musdes_komentar k ON t.id = k.topik_id
      LEFT JOIN musdes_polling p ON t.id = p.topik_id
      ${whereClause}
      GROUP BY t.id
      ORDER BY t.created_at DESC
    `, params);

    const formatted = rows.map(r => ({
      ...r,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
      updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : null
    }));

    res.json({ status: 'success', data: formatted });
  } catch (error) {
    console.error('Error fetching musdes:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil data musyawarah' });
  }
});

// GET - Statistik Musdes
router.get('/musdes/stats', async (req, res) => {
  try {
    const [totalTopik] = await pool.query('SELECT COUNT(*) AS total FROM musdes_topik');
    const [topikAktif] = await pool.query("SELECT COUNT(*) AS total FROM musdes_topik WHERE status = 'Aktif'");
    const [totalKomentar] = await pool.query('SELECT COUNT(*) AS total FROM musdes_komentar');
    const [totalPolling] = await pool.query('SELECT COUNT(*) AS total FROM musdes_polling');
    const [pollingAktif] = await pool.query("SELECT COUNT(*) AS total FROM musdes_polling WHERE deadline IS NULL OR deadline > NOW()");
    const [totalVotes] = await pool.query('SELECT COUNT(*) AS total FROM musdes_votes');
    const [partisipanUnik] = await pool.query('SELECT COUNT(DISTINCT username) AS total FROM musdes_votes');

    res.json({
      status: 'success',
      data: {
        total_topik: totalTopik[0].total,
        topik_aktif: topikAktif[0].total,
        total_komentar: totalKomentar[0].total,
        total_polling: totalPolling[0].total,
        polling_aktif: pollingAktif[0].total,
        total_votes: totalVotes[0].total,
        partisipan_unik: partisipanUnik[0].total
      }
    });
  } catch (error) {
    console.error('Error fetching musdes stats:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil statistik musyawarah' });
  }
});

// GET - Detail Topik + Komentar + Polling
router.get('/musdes/:id', async (req, res) => {
  try {
    const [topikRows] = await pool.query('SELECT * FROM musdes_topik WHERE id = ?', [req.params.id]);
    if (topikRows.length === 0) return res.status(404).json({ status: 'error', message: 'Topik tidak ditemukan.' });

    const topik = topikRows[0];
    topik.created_at = topik.created_at ? new Date(topik.created_at).toISOString() : null;
    topik.updated_at = topik.updated_at ? new Date(topik.updated_at).toISOString() : null;

    // Get komentar (flat list, client handles nesting via parent_id)
    const [komentar] = await pool.query(
      'SELECT * FROM musdes_komentar WHERE topik_id = ? ORDER BY created_at ASC',
      [req.params.id]
    );
    topik.komentar = komentar.map(k => ({
      ...k,
      created_at: k.created_at ? new Date(k.created_at).toISOString() : null
    }));

    // Get polling(s)
    const [polling] = await pool.query(
      'SELECT * FROM musdes_polling WHERE topik_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );

    // For each polling, get vote counts per option
    for (const p of polling) {
      try { p.opsi = JSON.parse(p.opsi); } catch(e) { p.opsi = []; }
      p.deadline = p.deadline ? new Date(p.deadline).toISOString() : null;

      const [votes] = await pool.query(
        'SELECT opsi_index, COUNT(*) AS jumlah FROM musdes_votes WHERE polling_id = ? GROUP BY opsi_index',
        [p.id]
      );
      p.vote_counts = {};
      votes.forEach(v => { p.vote_counts[v.opsi_index] = v.jumlah; });

      // Check if current user already voted
      if (req.session && req.session.user) {
        const [userVote] = await pool.query(
          'SELECT opsi_index FROM musdes_votes WHERE polling_id = ? AND username = ?',
          [p.id, req.session.user.username]
        );
        p.user_voted = userVote.length > 0 ? userVote[0].opsi_index : null;
      } else {
        p.user_voted = null;
      }
    }
    topik.polling = polling;

    res.json({ status: 'success', data: topik });
  } catch (error) {
    console.error('Error fetching musdes detail:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil detail musyawarah' });
  }
});

// POST - Buat Topik Baru (Admin/Operator)
router.post('/musdes', requireOperatorOrAdmin, async (req, res) => {
  const { judul, deskripsi, kategori, status: topikStatus } = req.body;
  if (!judul || !deskripsi) return res.status(400).json({ status: 'error', message: 'Judul dan deskripsi wajib diisi.' });

  try {
    const [result] = await pool.query(
      'INSERT INTO musdes_topik (judul, deskripsi, kategori, status, dibuat_oleh, role_pembuat) VALUES (?, ?, ?, ?, ?, ?)',
      [judul, deskripsi, kategori || 'Umum', topikStatus || 'Aktif', req.session.user.nama, req.session.user.role]
    );
    res.json({ status: 'success', message: 'Topik musyawarah berhasil dibuat!', data: { id: result.insertId } });
  } catch (error) {
    console.error('Error creating musdes:', error);
    res.status(500).json({ status: 'error', message: 'Gagal membuat topik musyawarah' });
  }
});

// PUT - Update Status Topik (Admin)
router.put('/musdes/:id', requireAdmin, async (req, res) => {
  try {
    const { status: newStatus, judul, deskripsi, kategori } = req.body;
    const updates = [];
    const params = [];
    if (newStatus) { updates.push('status = ?'); params.push(newStatus); }
    if (judul) { updates.push('judul = ?'); params.push(judul); }
    if (deskripsi) { updates.push('deskripsi = ?'); params.push(deskripsi); }
    if (kategori) { updates.push('kategori = ?'); params.push(kategori); }

    if (updates.length === 0) return res.status(400).json({ status: 'error', message: 'Tidak ada data yang diubah.' });

    params.push(req.params.id);
    const [result] = await pool.query(`UPDATE musdes_topik SET ${updates.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Topik tidak ditemukan.' });

    res.json({ status: 'success', message: 'Topik berhasil diperbarui.' });
  } catch (error) {
    console.error('Error updating musdes:', error);
    res.status(500).json({ status: 'error', message: 'Gagal memperbarui topik' });
  }
});

// DELETE - Hapus Topik (Admin)
router.delete('/musdes/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM musdes_topik WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Topik tidak ditemukan.' });
    res.json({ status: 'success', message: 'Topik musyawarah berhasil dihapus.' });
  } catch (error) {
    console.error('Error deleting musdes:', error);
    res.status(500).json({ status: 'error', message: 'Gagal menghapus topik' });
  }
});

// POST - Tambah Komentar (Login Required - Semua Role)
router.post('/musdes/:id/komentar', requireAuth, async (req, res) => {
  const { isi, parent_id } = req.body;
  if (!isi) return res.status(400).json({ status: 'error', message: 'Isi komentar wajib diisi.' });

  try {
    // Check topik exists and is active
    const [topik] = await pool.query('SELECT id, status FROM musdes_topik WHERE id = ?', [req.params.id]);
    if (topik.length === 0) return res.status(404).json({ status: 'error', message: 'Topik tidak ditemukan.' });
    if (topik[0].status === 'Ditutup') return res.status(400).json({ status: 'error', message: 'Topik sudah ditutup, tidak bisa menambah komentar.' });

    const [result] = await pool.query(
      'INSERT INTO musdes_komentar (topik_id, parent_id, nama, role_penulis, isi) VALUES (?, ?, ?, ?, ?)',
      [req.params.id, parent_id || null, req.session.user.nama, req.session.user.role, isi]
    );

    // Update komentar count
    await pool.query('UPDATE musdes_topik SET jumlah_komentar = jumlah_komentar + 1 WHERE id = ?', [req.params.id]);

    res.json({ status: 'success', message: 'Komentar berhasil ditambahkan!', data: { id: result.insertId } });
  } catch (error) {
    console.error('Error adding komentar:', error);
    res.status(500).json({ status: 'error', message: 'Gagal menambahkan komentar' });
  }
});

// POST - Buat Polling pada Topik (Admin/Operator)
router.post('/musdes/:id/polling', requireOperatorOrAdmin, async (req, res) => {
  const { judul, opsi, deadline } = req.body;
  if (!judul || !opsi || !Array.isArray(opsi) || opsi.length < 2) {
    return res.status(400).json({ status: 'error', message: 'Judul dan minimal 2 opsi wajib diisi.' });
  }

  try {
    // Check topik exists
    const [topik] = await pool.query('SELECT id FROM musdes_topik WHERE id = ?', [req.params.id]);
    if (topik.length === 0) return res.status(404).json({ status: 'error', message: 'Topik tidak ditemukan.' });

    const [result] = await pool.query(
      'INSERT INTO musdes_polling (topik_id, judul, opsi, deadline) VALUES (?, ?, ?, ?)',
      [req.params.id, judul, JSON.stringify(opsi), deadline || null]
    );

    res.json({ status: 'success', message: 'Polling berhasil dibuat!', data: { id: result.insertId } });
  } catch (error) {
    console.error('Error creating polling:', error);
    res.status(500).json({ status: 'error', message: 'Gagal membuat polling' });
  }
});

// POST - Vote pada Polling (Login Required)
router.post('/musdes/polling/:id/vote', requireAuth, async (req, res) => {
  const { opsi_index } = req.body;
  if (opsi_index === undefined || opsi_index === null) {
    return res.status(400).json({ status: 'error', message: 'Pilihan opsi wajib diisi.' });
  }

  try {
    // Check polling exists
    const [polling] = await pool.query('SELECT * FROM musdes_polling WHERE id = ?', [req.params.id]);
    if (polling.length === 0) return res.status(404).json({ status: 'error', message: 'Polling tidak ditemukan.' });

    const p = polling[0];
    let opsiArr;
    try { opsiArr = JSON.parse(p.opsi); } catch(e) { opsiArr = []; }

    // Validate opsi_index
    if (opsi_index < 0 || opsi_index >= opsiArr.length) {
      return res.status(400).json({ status: 'error', message: 'Pilihan opsi tidak valid.' });
    }

    // Check deadline
    if (p.deadline && new Date(p.deadline) < new Date()) {
      return res.status(400).json({ status: 'error', message: 'Polling sudah berakhir.' });
    }

    // Check if already voted
    const [existing] = await pool.query(
      'SELECT id FROM musdes_votes WHERE polling_id = ? AND username = ?',
      [req.params.id, req.session.user.username]
    );
    if (existing.length > 0) {
      return res.status(400).json({ status: 'error', message: 'Anda sudah memberikan suara pada polling ini.' });
    }

    // Insert vote
    await pool.query(
      'INSERT INTO musdes_votes (polling_id, username, opsi_index) VALUES (?, ?, ?)',
      [req.params.id, req.session.user.username, opsi_index]
    );

    // Update total votes
    await pool.query('UPDATE musdes_polling SET total_votes = total_votes + 1 WHERE id = ?', [req.params.id]);

    res.json({ status: 'success', message: 'Suara Anda berhasil dicatat!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ status: 'error', message: 'Anda sudah memberikan suara pada polling ini.' });
    }
    console.error('Error voting:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mencatat suara' });
  }
});

// =====================================================
// DESA DIGITAL: UPDATE STATUS SURAT, RINGKASAN LAYANAN,
// PROFIL DESA DETAIL, POTENSI DESA, & WA CENTER CHATBOT
// =====================================================

const WA_CENTER_INFO = {
  nomor: '6282220555247',
  display: '0822-2055-5247',
  jam_layanan: 'Senin–Kamis 08.00–15.00 WIB | Jumat 08.00–11.30 WIB',
  chatbot_aktif: '24 Jam / 7 Hari (Otomatis)'
};

const KATALOG_LAYANAN_SURAT = [
  {
    jenis: 'SK Domisili',
    kode: 'DOM',
    estimasi: '1 Hari Kerja',
    biaya: 'Gratis (Rp 0)',
    syarat: ['Fotokopi KTP-el & Kartu Keluarga (KK)', 'Surat Pengantar RT/RW setempat']
  },
  {
    jenis: 'SK Tidak Mampu',
    kode: 'SKTM',
    estimasi: '1 Hari Kerja',
    biaya: 'Gratis (Rp 0)',
    syarat: ['Fotokopi KTP-el & Kartu Keluarga (KK)', 'Surat Pengantar RT/RW', 'Keterangan tujuan (Sekolah/RS/Bansos)']
  },
  {
    jenis: 'SK Usaha',
    kode: 'SKU',
    estimasi: '1 Hari Kerja',
    biaya: 'Gratis (Rp 0)',
    syarat: ['Fotokopi KTP-el & KK', 'Nama & alamat lokasi usaha', 'Foto tempat usaha (opsional saat verifikasi)']
  },
  {
    jenis: 'Surat Pengantar',
    kode: 'PNG',
    estimasi: 'Selesai di Hari Sama',
    biaya: 'Gratis (Rp 0)',
    syarat: ['Fotokopi KTP-el / KK', 'Keterangan keperluan pengantar (SKCK/Bank/KUA)']
  },
  {
    jenis: 'SK Kelahiran',
    kode: 'LHR',
    estimasi: '1 Hari Kerja',
    biaya: 'Gratis (Rp 0)',
    syarat: ['Surat Keterangan Lahir dari Bidan/RS', 'Fotokopi KTP Orang Tua & KK', 'Buku Nikah / Akta Perkawinan']
  },
  {
    jenis: 'SK Kematian',
    kode: 'KMT',
    estimasi: 'Selesai di Hari Sama',
    biaya: 'Gratis (Rp 0)',
    syarat: ['KTP & KK almarhum/almarhumah', 'KTP Pelapor & Surat Pengantar RT/RW']
  },
  {
    jenis: 'Surat Pindah',
    kode: 'PND',
    estimasi: '1–2 Hari Kerja',
    biaya: 'Gratis (Rp 0)',
    syarat: ['KTP-el & KK Asli', 'Alamat tujuan pindah lengkap (Desa/Kec/Kab/Prov)']
  }
];

// PUT - Update Status Permohonan Surat (RT / RW / Perangkat / Operator / Admin)
router.put('/surat/:id/status', requireRoles('admin', 'operator', 'perangkat', 'rt', 'rw'), async (req, res) => {
  const { status } = req.body;
  const allowed = ['Menunggu', 'Disetujui RT', 'Disetujui RW', 'Diproses', 'Selesai', 'Ditolak'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ status: 'error', message: `Status tidak valid. Pilihan: ${allowed.join(', ')}.` });
  }
  try {
    const numericId = await isNumericIdColumn('permohonan_surat');
    let queryId = req.params.id;
    if (numericId) {
      queryId = parsePrefixedNumericId(req.params.id, 'SRT');
      if (queryId === null) return res.status(404).json({ status: 'error', message: 'Permohonan surat tidak ditemukan.' });
    }
    const [result] = await pool.query('UPDATE permohonan_surat SET status = ? WHERE id = ?', [status, queryId]);
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Permohonan surat tidak ditemukan.' });
    res.json({ status: 'success', message: `Status surat berhasil diperbarui menjadi ${status}.`, data: { id: formatPrefixedId(queryId, 'SRT'), status } });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal memperbarui status surat.' });
  }
});

// GET - Katalog Layanan & Ringkasan Transaksi Desa Digital
router.get('/layanan/summary', async (req, res) => {
  const safeCount = async (sql) => {
    try {
      const [rows] = await pool.query(sql);
      return Number(rows[0]?.total || 0);
    } catch { return 0; }
  };

  try {
    const [
      suratTotal, suratMenunggu, suratDiproses, suratSelesai,
      pengaduanTotal, pengaduanSelesai,
      pendudukTotal, kkTotal,
      nasabahTotal, transaksiSampahTotal,
      bansosPenerimaTotal, umkmTotal, beritaTotal
    ] = await Promise.all([
      safeCount('SELECT COUNT(*) AS total FROM permohonan_surat'),
      safeCount("SELECT COUNT(*) AS total FROM permohonan_surat WHERE status = 'Menunggu'"),
      safeCount("SELECT COUNT(*) AS total FROM permohonan_surat WHERE status = 'Diproses'"),
      safeCount("SELECT COUNT(*) AS total FROM permohonan_surat WHERE status = 'Selesai'"),
      safeCount('SELECT COUNT(*) AS total FROM pengaduan'),
      safeCount("SELECT COUNT(*) AS total FROM pengaduan WHERE status = 'Selesai'"),
      safeCount("SELECT COUNT(*) AS total FROM siak_gunungwangi WHERE `COL 1` IS NOT NULL AND `COL 1` != '' AND `COL 1` NOT LIKE '%NIK%'"),
      safeCount("SELECT COUNT(DISTINCT `COL 15`) AS total FROM siak_gunungwangi WHERE `COL 15` IS NOT NULL AND `COL 15` != '' AND `COL 15` != 'NO_KK'"),
      safeCount('SELECT COUNT(*) AS total FROM bank_sampah_nasabah'),
      safeCount('SELECT COUNT(*) AS total FROM bank_sampah_transaksi'),
      safeCount('SELECT COUNT(*) AS total FROM bansos_penerima'),
      safeCount('SELECT COUNT(*) AS total FROM umkm_lapak'),
      safeCount('SELECT COUNT(*) AS total FROM berita')
    ]);

    res.json({
      status: 'success',
      data: {
        surat: { total: suratTotal, menunggu: suratMenunggu, diproses: suratDiproses, selesai: suratSelesai },
        pengaduan: { total: pengaduanTotal, selesai: pengaduanSelesai },
        penduduk: { total: pendudukTotal, kk: kkTotal },
        bank_sampah: { nasabah: nasabahTotal, transaksi: transaksiSampahTotal },
        bansos: { penerima: bansosPenerimaTotal },
        umkm: { total: umkmTotal },
        berita: { total: beritaTotal },
        wa_center: WA_CENTER_INFO,
        katalog_surat: KATALOG_LAYANAN_SURAT
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal memuat ringkasan layanan desa digital.' });
  }
});

// GET - Detail Informasi Profil Desa
router.get('/profil-desa', async (req, res) => {
  let penduduk = 0;
  let kk = 0;
  let umkm = 0;
  try {
    const [p] = await pool.query("SELECT COUNT(*) AS total, COUNT(DISTINCT `COL 15`) AS total_kk FROM siak_gunungwangi WHERE `COL 1` IS NOT NULL AND `COL 1` != '' AND `COL 1` NOT LIKE '%NIK%'");
    penduduk = Number(p[0]?.total || 0);
    kk = Number(p[0]?.total_kk || 0);
    const [u] = await pool.query('SELECT COUNT(*) AS total FROM umkm_lapak');
    umkm = Number(u[0]?.total || 0);
  } catch {}

  res.json({
    status: 'success',
    data: {
      identitas: {
        nama: 'Desa Gunungwangi',
        kecamatan: 'Argapura',
        kabupaten: 'Majalengka',
        provinsi: 'Jawa Barat',
        kode_pos: '45462',
        luas_wilayah: '± 850 Ha',
        ketinggian: '800 – 1.200 mdpl',
        suhu_rata: '18°C – 24°C',
        jumlah_rw: 6,
        jumlah_rt: 24,
        kepala_desa: 'TATA WIHARTA',
        status_idm: 'Desa Maju (Menuju Mandiri Digital)'
      },
      demografi_live: { penduduk, kk, umkm },
      batas_wilayah: {
        utara: 'Desa Sukasari Kidul & Lereng Gunung Ciremai',
        selatan: 'Desa Sagara & Wilayah Kecamatan Argapura',
        timur: 'Kawasan Taman Nasional Gunung Ciremai (TNGC)',
        barat: 'Desa Cibunut & Desa Tejamulya'
      },
      pembagian_wilayah: [
        { nama: 'Dusun / Blok Manis', rw: 'RW 001', fokus: 'Pusat Pemerintahan, Balai Desa & UMKM' },
        { nama: 'Dusun / Blok Pahing', rw: 'RW 002', fokus: 'Pemukiman & Pertanian Hortikultura' },
        { nama: 'Dusun Cibeureum / Blok Pon', rw: 'RW 003', fokus: 'Perkebunan Kopi & Akses Jalan Utama' },
        { nama: 'Dusun / Blok Wage', rw: 'RW 004', fokus: 'Lahan Sayuran Dataran Tinggi & Irigasi' },
        { nama: 'Dusun Sukamanah / Blok Kliwon', rw: 'RW 005', fokus: 'Terasering Wisata & Edukasi Eco Garden' },
        { nama: 'Dusun / Blok Rabu', rw: 'RW 006', fokus: 'Sentra Pertanian & Bank Sampah Warga' }
      ],
      sarana_prasarana: [
        { kategori: 'Pendidikan', detail: 'PAUD/TK, SDN Gunungwangi, Madrasah Diniyah', icon: 'ti-school' },
        { kategori: 'Kesehatan', detail: '6 Titik Posyandu Balita & Lansia, Polindes / Bidan Desa', icon: 'ti-heart' },
        { kategori: 'Pemerintahan & Digital', detail: 'Kantor & Balai Desa, Layanan e-Surat, WA Center & Chatbot 24/7', icon: 'ti-device-desktop' },
        { kategori: 'Ekonomi & Lingkungan', detail: 'BUMDes Saluyu, Lapak UMKM Ber-NIB, Bank Sampah Desa & Eco Garden', icon: 'ti-building-store' }
      ],
      wa_center: WA_CENTER_INFO
    }
  });
});

// GET - Potensi Desa Gunungwangi
router.get('/potensi', async (req, res) => {
  let umkmCount = 0;
  let nasabahCount = 0;
  let unitBumdes = 0;
  try {
    const [u] = await pool.query('SELECT COUNT(*) AS total FROM umkm_lapak');
    umkmCount = Number(u[0]?.total || 0);
    const [n] = await pool.query('SELECT COUNT(*) AS total FROM bank_sampah_nasabah');
    nasabahCount = Number(n[0]?.total || 0);
    const [b] = await pool.query('SELECT COUNT(*) AS total FROM bumdes_unit_usaha');
    unitBumdes = Number(b[0]?.total || 0);
  } catch {}

  const potensiList = [
    {
      id: 'kopi-gunungwangi',
      judul: 'Perkebunan Kopi Lereng Gunung Ciremai',
      kategori: 'Pertanian & Kopi',
      lokasi: 'Dusun Cibeureum & Lereng Timur (900–1.200 mdpl)',
      gambar: '/images/galeri/kebun-kopi.jpeg',
      ringkasan: 'Kopi Arabika dan Robusta petik merah khas dataran tinggi Argapura dengan cita rasa aromatik dan potensi ekspor/kemitraan roastery.',
      highlight: 'Komoditas Unggulan Desa',
      metrik: '± 120 Ha lahan perkebunan rakyat',
      tautan: '/lapak',
      tautan_label: 'Lihat Produk di Lapak Desa'
    },
    {
      id: 'hortikultura-sayuran',
      judul: 'Sentra Hortikultura & Pertanian Terasering',
      kategori: 'Pertanian & Kopi',
      lokasi: 'Blok Pahing, Wage & Rabu',
      gambar: '/images/galeri/petani-sawah.jpeg',
      ringkasan: 'Lahan subur vulkanik menghasilkan bawang daun, kol, wortel, cabai, dan sayuran organik untuk pasokan pasar Majalengka & Cirebon.',
      highlight: 'Ketahanan Pangan & Hidroponik',
      metrik: 'Panen bergilir sepanjang tahun',
      tautan: '/berita',
      tautan_label: 'Lihat Berita Pertanian'
    },
    {
      id: 'wisata-terasering',
      judul: 'Ekowisata Panorama Terasering & Agrowisata',
      kategori: 'Wisata Alam',
      lokasi: 'Dusun Sukamanah & Bukit Gunungwangi',
      gambar: '/images/galeri/terasering-gunung.jpeg',
      ringkasan: 'Lanskap terasering hijau berlatar Gunung Ciremai, udara sejuk 18–24°C, wisata edukasi petik kopi, dan spot fotografi alam.',
      highlight: 'Destinasi Wisata Alam Argapura',
      metrik: 'Ketinggian 800–1.200 mdpl',
      tautan: '/peta',
      tautan_label: 'Lihat Lokasi di Peta Desa'
    },
    {
      id: 'suasana-agrowisata',
      judul: 'Desa Wisata Budaya & Kearifan Lokal Sunda',
      kategori: 'Wisata Alam',
      lokasi: 'Seluruh Wilayah Desa Gunungwangi',
      gambar: '/images/galeri/suasana-desa.jpeg',
      ringkasan: 'Tradisi gotong royong, suasana pedesaan asri, homestay warga potensial, serta wisata kuliner olahan hasil tani dan PKK.',
      highlight: 'Wisata Edukasi & KKM',
      metrik: '6 RW / 24 RT aktif bergotong royong',
      tautan: '/galeri',
      tautan_label: 'Jelajahi Galeri Desa'
    },
    {
      id: 'umkm-bumdes',
      judul: 'UMKM Ber-NIB & BUMDes Saluyu',
      kategori: 'UMKM & BUMDes',
      lokasi: 'Balai Desa & Sentra Ekonomi Warga',
      gambar: '/images/galeri/perkebunan-kopi.jpeg',
      ringkasan: 'Pemberdayaan pelaku usaha lokal melalui legalitas NIB, pengolahan pangan lokal (nugget sayur, keripik, kopi bubuk), dan unit usaha BUMDes Saluyu.',
      highlight: `${umkmCount || 'Puluhan'} UMKM Terdata`,
      metrik: `${unitBumdes || 1}+ Unit Usaha BUMDes Saluyu`,
      tautan: '/bumdes',
      tautan_label: 'Profil BUMDes Saluyu'
    },
    {
      id: 'ekonomi-sirkular',
      judul: 'Bank Sampah Digital & Eco Garden',
      kategori: 'Lingkungan',
      lokasi: 'Terintegrasi di 6 RW Desa Gunungwangi',
      gambar: '/images/galeri/kegiatan-desa-1.jpeg',
      ringkasan: 'Pengelolaan sampah terpadu berbasis Perdes No. 03/2026: warga menabung sampah terpilah menjadi saldo tabungan dan ruang hijau Eco Garden.',
      highlight: `${nasabahCount.toLocaleString('id-ID')} Nasabah Terdaftar`,
      metrik: 'Didukung Perdes 03/2026',
      tautan: '/bank-sampah',
      tautan_label: 'Buka Bank Sampah'
    }
  ];

  res.json({
    status: 'success',
    data: {
      ringkasan: {
        umkm_terdata: umkmCount,
        nasabah_bank_sampah: nasabahCount,
        unit_bumdes: unitBumdes,
        luas_wilayah: '± 850 Ha'
      },
      potensi: potensiList,
      wa_center: WA_CENTER_INFO
    }
  });
});

// POST - Chatbot Asisten Desa Digital & WA Center (Live DB + Knowledge Base)
router.post('/chatbot', async (req, res) => {
  const rawMsg = String(req.body?.message || '').trim();
  if (!rawMsg) {
    return res.status(400).json({ status: 'error', message: 'Pesan tidak boleh kosong.' });
  }

  const msg = rawMsg.toLowerCase();
  const waUrl = `https://wa.me/${WA_CENTER_INFO.nomor}?text=${encodeURIComponent(`Halo WA Center Desa Gunungwangi, saya ingin bertanya: ${rawMsg}`)}`;

  try {
    // 1. Deteksi Kode Resi Surat (SRT--X atau SRT-...)
    const srtMatch = rawMsg.toUpperCase().match(/\bSRT--?(\d+)\b/);
    if (srtMatch) {
      const numericId = await isNumericIdColumn('permohonan_surat');
      const queryId = numericId ? Number(srtMatch[1]) : srtMatch[0];
      const [rows] = await pool.query('SELECT * FROM permohonan_surat WHERE id = ?', [queryId]);
      if (rows.length > 0) {
        const d = rows[0];
        const tgl = new Date(d.tanggal).toISOString().split('T')[0];
        return res.json({
          status: 'success',
          data: {
            intent: 'track_surat',
            reply: `Status Resi **${formatPrefixedId(d.id, 'SRT')}**:\n• Jenis: ${d.jenis}\n• Pemohon: ${d.pemohon}\n• Tanggal: ${tgl}\n• Status: **${d.status}**\n\nJika surat berstatus *Selesai*, silakan ambil di Kantor Desa pada jam layanan (${WA_CENTER_INFO.jam_layanan}).`,
            links: [{ label: 'Buka Layanan Surat', url: '/surat' }],
            suggestions: ['Syarat buat surat', 'Jam layanan kantor', 'Hubungi WA Center']
          }
        });
      }
      return res.json({
        status: 'success',
        data: {
          intent: 'track_surat_not_found',
          reply: `Nomor resi **${srtMatch[0]}** belum ditemukan di sistem. Pastikan format benar (contoh: \`SRT--1\`) atau hubungi petugas WA Center.`,
          links: [{ label: 'Ajukan Surat Baru', url: '/surat' }, { label: 'Chat WA Center', url: waUrl, external: true }],
          suggestions: ['Syarat buat surat', 'Ajukan surat online']
        }
      });
    }

    // 2. Deteksi Cek Bansos via 16 digit NIK
    const nikMatch = rawMsg.match(/\b(\d{16})\b/);
    if (nikMatch) {
      const nik = nikMatch[1];
      const [rows] = await pool.query(
        'SELECT p.nama, p.status_penyaluran, p.periode, pr.nama_program, pr.singkatan FROM bansos_penerima p JOIN bansos_program pr ON p.program_id = pr.id WHERE p.nik = ?',
        [nik]
      );
      if (rows.length > 0) {
        const daftar = rows.map(r => `• ${r.singkatan} (${r.nama_program}) — Status: **${r.status_penyaluran}** (${r.periode || 'Periode aktif'})`).join('\n');
        return res.json({
          status: 'success',
          data: {
            intent: 'cek_bansos',
            reply: `Data Bansos untuk NIK **${nik.slice(0, 6)}******${nik.slice(-4)}** ditemukan:\n${daftar}`,
            links: [{ label: 'Lihat Detail di Halaman Bansos', url: '/bansos' }],
            suggestions: ['Info program bansos', 'Syarat buat surat', 'Hubungi WA Center']
          }
        });
      }
      return res.json({
        status: 'success',
        data: {
          intent: 'cek_bansos_empty',
          reply: `NIK **${nik.slice(0, 6)}******${nik.slice(-4)}** tidak terdaftar sebagai penerima Bansos aktif saat ini. Untuk klarifikasi DTKS/usulan baru, silakan hubungi Kasi Kesejahteraan melalui WA Center.`,
          links: [{ label: 'Halaman Cek Bansos', url: '/bansos' }, { label: 'Hubungi WA Center', url: waUrl, external: true }],
          suggestions: ['Info program bansos', 'Ajukan pengaduan']
        }
      });
    }

    // 3. Intent: Layanan Surat & Syarat
    if (/surat|domisili|sktm|tidak mampu|sku|usaha|pindah|kelahiran|kematian|syarat|resi|lacak/.test(msg)) {
      const daftar = KATALOG_LAYANAN_SURAT.map(s => `• **${s.jenis}** (${s.estimasi} · ${s.biaya})`).join('\n');
      return res.json({
        status: 'success',
        data: {
          intent: 'layanan_surat',
          reply: `Layanan **e-Surat Desa Gunungwangi** (GRATIS Rp 0):\n${daftar}\n\nKetik kode resi (contoh: \`SRT--1\`) untuk cek status surat, atau ajukan langsung secara online.`,
          links: [{ label: 'Ajukan Surat Online', url: '/surat' }],
          suggestions: ['Lacak SRT--1', 'Jam layanan kantor', 'Hubungi WA Center']
        }
      });
    }

    // 4. Intent: Bansos
    if (/bansos|bantuan|pkh|bpnt|blt|dtks/.test(msg)) {
      const [progs] = await pool.query('SELECT singkatan, nama_program, besaran FROM bansos_program LIMIT 6');
      const list = progs.length > 0
        ? progs.map(p => `• **${p.singkatan}** (${p.nama_program}): ${p.besaran}`).join('\n')
        : '• PKH, BPNT/Sembako, BLT-DD, BST, dan PBI-JKN';
      return res.json({
        status: 'success',
        data: {
          intent: 'bansos',
          reply: `Program Bantuan Sosial aktif di Desa Gunungwangi:\n${list}\n\nAnda dapat langsung mengetik **16 digit NIK** di chat ini untuk cek status penerimaan Bansos.`,
          links: [{ label: 'Buka Portal Cek Bansos', url: '/bansos' }],
          suggestions: ['Syarat buat surat', 'Ajukan pengaduan', 'Hubungi WA Center']
        }
      });
    }

    // 5. Intent: Potensi Desa / Wisata / Kopi / UMKM / BUMDes
    if (/potensi|kopi|wisata|terasering|pertanian|umkm|lapak|bumdes|produk/.test(msg)) {
      const [u] = await pool.query('SELECT COUNT(*) AS total FROM umkm_lapak');
      const umkmCount = Number(u[0]?.total || 0);
      return res.json({
        status: 'success',
        data: {
          intent: 'potensi_desa',
          reply: `**Potensi Unggulan Desa Gunungwangi** (800–1.200 mdpl, Lereng Gunung Ciremai):\n• **Perkebunan Kopi & Hortikultura**: Kopi Arabika/Robusta khas Argapura & sayuran dataran tinggi.\n• **Ekowisata Terasering**: Panorama alam asri & agrowisata kebun kopi.\n• **UMKM & BUMDes Saluyu**: ${umkmCount} pelaku UMKM terdata & unit usaha desa.\n• **Bank Sampah & Eco Garden**: Ekonomi sirkular berbasis Perdes No. 03/2026.`,
          links: [
            { label: 'Jelajahi Potensi Desa', url: '/potensi' },
            { label: 'Lapak UMKM', url: '/lapak' },
            { label: 'BUMDes Saluyu', url: '/bumdes' }
          ],
          suggestions: ['Info Bank Sampah', 'Profil & Batas Desa', 'Hubungi WA Center']
        }
      });
    }

    // 6. Intent: Penduduk / Statistik
    if (/penduduk|warga|statistik|demografi|jumlah|kk/.test(msg)) {
      const [p] = await pool.query("SELECT COUNT(*) AS total, COUNT(DISTINCT `COL 15`) AS total_kk FROM siak_gunungwangi WHERE `COL 1` IS NOT NULL AND `COL 1` != '' AND `COL 1` NOT LIKE '%NIK%'");
      const total = Number(p[0]?.total || 0).toLocaleString('id-ID');
      const kk = Number(p[0]?.total_kk || 0).toLocaleString('id-ID');
      return res.json({
        status: 'success',
        data: {
          intent: 'penduduk',
          reply: `Data Kependudukan Live Desa Gunungwangi:\n• Total Penduduk Terdata: **${total} jiwa**\n• Perkiraan Kepala Keluarga: **${kk} KK**\n• Wilayah Administrasi: **6 RW / 24 RT** (± 850 Ha).`,
          links: [{ label: 'Dashboard Statistik', url: '/dashboard' }, { label: 'Data Penduduk', url: '/penduduk' }],
          suggestions: ['Profil & Batas Desa', 'Potensi Desa', 'Transparansi APBDes']
        }
      });
    }

    // 7. Intent: Bank Sampah
    if (/sampah|eco garden|daur ulang|nasabah/.test(msg)) {
      const [n] = await pool.query('SELECT COUNT(*) AS total FROM bank_sampah_nasabah');
      return res.json({
        status: 'success',
        data: {
          intent: 'bank_sampah',
          reply: `**Bank Sampah Desa Gunungwangi** memiliki **${Number(n[0]?.total || 0).toLocaleString('id-ID')} nasabah terdaftar** sesuai Perdes No. 03 Tahun 2026. Warga bisa menabung sampah terpilah dan memantau saldo secara transparan.`,
          links: [{ label: 'Buka Bank Sampah', url: '/bank-sampah' }],
          suggestions: ['Potensi Desa', 'Produk Hukum', 'Hubungi WA Center']
        }
      });
    }

    // 8. Intent: Pengaduan / Aspirasi / Musdes
    if (/aduan|pengaduan|lapor|keluhan|aspirasi|musdes|musyawarah/.test(msg)) {
      return res.json({
        status: 'success',
        data: {
          intent: 'pengaduan',
          reply: `Warga dapat menyampaikan aspirasi, laporan infrastruktur, atau usulan pembangunan melalui **Pengaduan Online** (mendapat nomor tiket \`PGD--...\`) atau ikut berdiskusi & voting di **Musyawarah Desa (Musdes) Online**.`,
          links: [{ label: 'Kirim Pengaduan', url: '/pengaduan' }, { label: 'Buka Musdes Online', url: '/musdes' }],
          suggestions: ['Syarat buat surat', 'Hubungi WA Center']
        }
      });
    }

    // 9. Intent: Profil / Jam Layanan / Alamat / WA / Kepala Desa / APBDes
    if (/jam|buka|tutup|alamat|lokasi|kantor|kontak|wa|whatsapp|petugas|admin|kepala desa|profil|apbdes|idm/.test(msg)) {
      return res.json({
        status: 'success',
        data: {
          intent: 'info_desa',
          reply: `**Informasi Kantor & WA Center Desa Gunungwangi:**\n• Alamat: Desa Gunungwangi, Kec. Argapura, Kab. Majalengka, Jawa Barat 45462\n• Kepala Desa: **TATA WIHARTA**\n• Jam Pelayanan Kantor: ${WA_CENTER_INFO.jam_layanan}\n• WA Center Resmi: **${WA_CENTER_INFO.display}** (Chatbot aktif 24/7)`,
          links: [
            { label: 'Profil Lengkap Desa', url: '/profil' },
            { label: 'Chat Langsung WA Center', url: waUrl, external: true }
          ],
          suggestions: ['Syarat buat surat', 'Potensi Desa', 'Statistik Penduduk']
        }
      });
    }

    // Default greeting / fallback menu
    return res.json({
      status: 'success',
      data: {
        intent: 'fallback',
        reply: `Halo! Saya **Asisten Virtual Desa Digital Gunungwangi**. Saya bisa membantu Anda 24/7 untuk:\n• 📄 **Syarat & Pengajuan Surat** (atau ketik kode resi misal \`SRT--1\`)\n• 🎁 **Cek Status Bansos** (ketik langsung 16 digit NIK)\n• 📊 **Statistik Penduduk & Profil Desa**\n• 🌱 **Potensi Desa, UMKM, BUMDes & Bank Sampah**\n• 💬 **Terhubung ke Petugas WA Center (${WA_CENTER_INFO.display})**`,
        links: [
          { label: 'Layanan e-Surat', url: '/surat' },
          { label: 'Potensi Desa', url: '/potensi' },
          { label: 'Chat Petugas WA', url: waUrl, external: true }
        ],
        suggestions: ['Syarat buat surat', 'Potensi Desa', 'Statistik Penduduk', 'Info Bansos', 'Jam layanan kantor']
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Asisten chatbot sedang mengalami gangguan sementara.' });
  }
});

// =====================================================
// PORTAL MOBILE MULTI-ROLE API:
// - Registrasi Warga Luar Desa (Pindah Masuk)
// - Dashboard Khusus per Role (warga, rt, rw, perangkat, admin, warga_luar)
// - Transaksi Permohonan Pindah Masuk & Balasan Pengaduan
// - Manajemen Akun Master Admin
// =====================================================

// POST - Registrasi / Aktivasi Akun Warga Luar Desa (Calon Pendatang)
router.post('/register-pendatang', async (req, res) => {
  const nik = String(req.body?.nik || '').trim();
  const nama = String(req.body?.nama || '').trim();
  const tglLahirRaw = String(req.body?.tgl_lahir || '').trim();
  const asalDaerah = String(req.body?.asal_daerah || '').trim();
  const noHp = String(req.body?.no_hp || '').trim();

  if (!/^\d{16}$/.test(nik)) {
    return res.status(400).json({ status: 'error', message: 'NIK harus terdiri dari tepat 16 digit angka.' });
  }
  if (!nama || !tglLahirRaw || !asalDaerah) {
    return res.status(400).json({ status: 'error', message: 'Nama lengkap, tanggal lahir, dan daerah asal wajib diisi.' });
  }

  const normalizedDob = normalizeBirthDate(tglLahirRaw);
  if (!normalizedDob) {
    return res.status(400).json({ status: 'error', message: 'Format tanggal lahir tidak valid (gunakan DD/MM/YYYY atau pilih tanggal).' });
  }
  const formattedDob = `${normalizedDob.slice(0, 2)}/${normalizedDob.slice(2, 4)}/${normalizedDob.slice(4, 8)}`;

  try {
    await ensurePortalSchema();

    // Cek apakah sudah terdaftar sebagai warga asli di SIAK Gunungwangi
    const [siakRows] = await pool.query('SELECT `COL 1` AS nik FROM siak_gunungwangi WHERE `COL 1` = ? LIMIT 1', [nik]);
    if (siakRows.length > 0) {
      return res.status(409).json({
        status: 'error',
        message: 'NIK Anda sudah terdaftar sebagai Warga Desa Gunungwangi. Silakan login pada tab Warga / RT / RW menggunakan NIK dan Tanggal Lahir.'
      });
    }

    const [existing] = await pool.query('SELECT * FROM users WHERE username = ? OR nik = ? LIMIT 1', [nik, nik]);
    if (existing.length > 0) {
      return res.status(409).json({
        status: 'error',
        message: 'NIK sudah memiliki akun pendatang. Silakan langsung masuk menggunakan NIK dan Tanggal Lahir Anda.'
      });
    }

    const hash = await bcrypt.hash(formattedDob, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password, nama, role, nik, tgl_lahir, asal_daerah, no_hp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nik, hash, nama, 'warga_luar', nik, formattedDob, asalDaerah, noHp]
    );

    req.session.user = {
      id: result.insertId,
      username: nik,
      nik,
      nama,
      role: 'warga_luar',
      tgl_lahir: formattedDob,
      asal_daerah: asalDaerah,
      no_hp: noHp
    };

    res.json({
      status: 'success',
      message: 'Akun Warga Luar Desa berhasil didaftarkan! Anda otomatis masuk ke Portal Pindah Masuk.',
      user: req.session.user
    });
  } catch (error) {
    console.error('Register pendatang error:', error);
    res.status(500).json({ status: 'error', message: 'Gagal mendaftarkan akun pendatang.' });
  }
});

// PUT - Update Status & Balasan Pengaduan (RT / RW / Perangkat / Operator / Admin)
router.put('/pengaduan/:id/status', requireRoles('admin', 'operator', 'perangkat', 'rt', 'rw'), async (req, res) => {
  const { status, balasan } = req.body;
  const allowed = ['Dikirim', 'Diproses', 'Selesai', 'Ditolak'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ status: 'error', message: `Status tidak valid. Pilihan: ${allowed.join(', ')}.` });
  }
  try {
    const numericId = await isNumericIdColumn('pengaduan');
    let queryId = req.params.id;
    if (numericId) {
      queryId = parsePrefixedNumericId(req.params.id, 'PGD');
      if (queryId === null) return res.status(404).json({ status: 'error', message: 'Pengaduan tidak ditemukan.' });
    }
    const [result] = await pool.query(
      'UPDATE pengaduan SET status = ?, balasan = COALESCE(?, balasan) WHERE id = ?',
      [status, balasan !== undefined ? String(balasan) : null, queryId]
    );
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Pengaduan tidak ditemukan.' });
    res.json({ status: 'success', message: 'Status & balasan pengaduan diperbarui.', data: { id: formatPrefixedId(queryId, 'PGD'), status } });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal memperbarui pengaduan.' });
  }
});

// GET - Daftar Permohonan Pindah Masuk
router.get('/pindah-masuk', requireAuth, async (req, res) => {
  try {
    await ensurePortalSchema();
    const user = req.session.user;
    let rows;
    if (['admin', 'operator', 'perangkat'].includes(user.role)) {
      [rows] = await pool.query('SELECT * FROM permohonan_pindah_masuk ORDER BY created_at DESC LIMIT 50');
    } else if (user.role === 'rw' && user.rw) {
      [rows] = await pool.query('SELECT * FROM permohonan_pindah_masuk WHERE tujuan_rw = ? ORDER BY created_at DESC LIMIT 50', [user.rw]);
    } else if (user.role === 'rt' && user.rt) {
      [rows] = await pool.query('SELECT * FROM permohonan_pindah_masuk WHERE tujuan_rw = ? AND tujuan_rt = ? ORDER BY created_at DESC LIMIT 50', [user.rw || '005', user.rt]);
    } else {
      [rows] = await pool.query('SELECT * FROM permohonan_pindah_masuk WHERE nik = ? ORDER BY created_at DESC LIMIT 20', [user.nik || user.username]);
    }
    res.json({ status: 'success', data: rows });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal memuat data permohonan pindah masuk.' });
  }
});

// POST - Ajukan Permohonan Pindah Masuk (Warga Luar Desa)
router.post('/pindah-masuk', requireAuth, async (req, res) => {
  const user = req.session.user;
  const nik = String(req.body?.nik || user.nik || user.username || '').trim();
  const nama = String(req.body?.nama || user.nama || '').trim();
  const tglLahir = String(req.body?.tgl_lahir || user.tgl_lahir || '').trim();
  const noHp = String(req.body?.no_hp || user.no_hp || '').trim();
  const asalDaerah = String(req.body?.asal_daerah || user.asal_daerah || '').trim();
  const tujuanRw = String(req.body?.tujuan_rw || '001').trim();
  const tujuanRt = String(req.body?.tujuan_rt || '001').trim();
  const tujuanDusun = String(req.body?.tujuan_dusun || 'Blok Manis').trim();
  const noSkpwni = String(req.body?.no_skpwni || '').trim();
  const alasan = String(req.body?.alasan || '').trim();
  const jumlahPengikut = Math.max(0, parseInt(req.body?.jumlah_pengikut || 0, 10) || 0);

  if (!nik || !nama || !asalDaerah) {
    return res.status(400).json({ status: 'error', message: 'NIK, Nama, dan Daerah Asal wajib diisi.' });
  }

  try {
    await ensurePortalSchema();
    const tempCode = `PMD--${Date.now().toString().slice(-6)}`;
    const [result] = await pool.query(
      `INSERT INTO permohonan_pindah_masuk
       (kode, nik, nama, tgl_lahir, no_hp, asal_daerah, tujuan_rw, tujuan_rt, tujuan_dusun, no_skpwni, alasan, jumlah_pengikut, status, catatan_petugas)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu Verifikasi RT/RW', '')`,
      [tempCode, nik, nama, tglLahir || '-', noHp, asalDaerah, tujuanRw, tujuanRt, tujuanDusun, noSkpwni, alasan, jumlahPengikut]
    );
    const finalCode = `PMD--${result.insertId}`;
    await pool.query('UPDATE permohonan_pindah_masuk SET kode = ? WHERE id = ?', [finalCode, result.insertId]);

    res.json({
      status: 'success',
      message: 'Permohonan pindah masuk ke Desa Gunungwangi berhasil dikirim!',
      data: { id: result.insertId, kode: finalCode, status: 'Menunggu Verifikasi RT/RW' }
    });
  } catch (error) {
    console.error('Error creating pindah-masuk:', error);
    res.status(500).json({ status: 'error', message: 'Gagal menyimpan permohonan pindah masuk.' });
  }
});

// PUT - Verifikasi / Update Status Permohonan Pindah Masuk
router.put('/pindah-masuk/:id/status', requireRoles('admin', 'operator', 'perangkat', 'rt', 'rw'), async (req, res) => {
  const { status, catatan_petugas } = req.body;
  const allowed = ['Menunggu Verifikasi RT/RW', 'Disetujui RT/RW', 'Diproses Desa', 'Disetujui & Terdaftar', 'Ditolak'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ status: 'error', message: 'Status pindah masuk tidak valid.' });
  }
  try {
    await ensurePortalSchema();
    const rawId = String(req.params.id);
    const [result] = await pool.query(
      'UPDATE permohonan_pindah_masuk SET status = ?, catatan_petugas = COALESCE(?, catatan_petugas) WHERE id = ? OR kode = ?',
      [status, catatan_petugas !== undefined ? String(catatan_petugas) : null, Number(rawId) || 0, rawId]
    );
    if (result.affectedRows === 0) return res.status(404).json({ status: 'error', message: 'Permohonan pindah masuk tidak ditemukan.' });
    res.json({ status: 'success', message: `Status permohonan diperbarui menjadi ${status}.` });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal memperbarui status pindah masuk.' });
  }
});

// GET - Dashboard Data Terpadu Sesuai Role (/mobile)
router.get('/portal/me', requireAuth, async (req, res) => {
  try {
    await ensurePortalSchema();
    const user = req.session.user;
    const role = user.role === 'user' ? 'warga' : (user.role === 'operator' ? 'perangkat' : user.role);

    const payload = {
      user,
      effective_role: role,
      wa_center: WA_CENTER_INFO
    };

    if (role === 'warga') {
      const nik = user.nik || user.username;
      const [suratRows] = await pool.query('SELECT * FROM permohonan_surat WHERE nik = ? ORDER BY tanggal DESC, id DESC LIMIT 15', [nik]);
      const [bansosRows] = await pool.query(
        'SELECT p.status_penyaluran, p.periode, pr.nama_program, pr.singkatan, pr.besaran FROM bansos_penerima p JOIN bansos_program pr ON p.program_id = pr.id WHERE p.nik = ?',
        [nik]
      );
      const [sampahRows] = await pool.query('SELECT id, nama, saldo_kg, saldo_rp, status FROM bank_sampah_nasabah WHERE nama = ? LIMIT 1', [user.nama]);
      payload.warga = {
        surat_saya: suratRows.map(r => ({ ...r, id: formatPrefixedId(r.id, 'SRT'), tanggal: new Date(r.tanggal).toISOString().split('T')[0] })),
        bansos_saya: bansosRows,
        bank_sampah: sampahRows[0] || null
      };
    } else if (role === 'rt') {
      const rw = user.rw || '005';
      const rt = user.rt || '010';
      const [wargaRt] = await pool.query(
        "SELECT `COL 1` AS nik, `COL 2` AS nama, `COL 3` AS jk, `COL 9` AS shdk, `COL 12` AS pekerjaan, `COL 15` AS no_kk FROM siak_gunungwangi WHERE `COL 24` = ? AND `COL 25` = ? AND `COL 1` NOT LIKE '%NIK%' LIMIT 40",
        [rw, rt]
      );
      const [statRt] = await pool.query(
        "SELECT COUNT(*) AS total_jiwa, COUNT(DISTINCT `COL 15`) AS total_kk, SUM(CASE WHEN `COL 3`='L' THEN 1 ELSE 0 END) AS laki, SUM(CASE WHEN `COL 3`='P' THEN 1 ELSE 0 END) AS perempuan FROM siak_gunungwangi WHERE `COL 24` = ? AND `COL 25` = ? AND `COL 1` NOT LIKE '%NIK%'",
        [rw, rt]
      );
      const [suratList] = await pool.query('SELECT * FROM permohonan_surat ORDER BY tanggal DESC, id DESC LIMIT 15');
      const [aduanList] = await pool.query('SELECT * FROM pengaduan ORDER BY tanggal DESC, id DESC LIMIT 10');
      const [pindahList] = await pool.query('SELECT * FROM permohonan_pindah_masuk WHERE tujuan_rw = ? AND tujuan_rt = ? ORDER BY created_at DESC LIMIT 10', [rw, rt]);
      payload.rt = {
        wilayah: { rw, rt, dusun: user.dusun || 'Desa Gunungwangi' },
        statistik: statRt[0] || { total_jiwa: 0, total_kk: 0, laki: 0, perempuan: 0 },
        warga_sample: wargaRt.map(w => ({ ...w, nik: w.nik ? `${w.nik.slice(0, 6)}******${w.nik.slice(-4)}` : '-' })),
        surat_antrean: suratList.map(r => ({ ...r, id: formatPrefixedId(r.id, 'SRT'), tanggal: new Date(r.tanggal).toISOString().split('T')[0] })),
        pengaduan: aduanList.map(r => ({ ...r, id: formatPrefixedId(r.id, 'PGD'), tanggal: new Date(r.tanggal).toISOString().split('T')[0] })),
        pindah_masuk: pindahList
      };
    } else if (role === 'rw') {
      const rw = user.rw || '005';
      const [rekapPerRt] = await pool.query(
        "SELECT `COL 25` AS rt, COUNT(*) AS total_jiwa, COUNT(DISTINCT `COL 15`) AS total_kk FROM siak_gunungwangi WHERE `COL 24` = ? AND `COL 1` NOT LIKE '%NIK%' GROUP BY `COL 25` ORDER BY `COL 25` ASC",
        [rw]
      );
      const [suratList] = await pool.query('SELECT * FROM permohonan_surat ORDER BY tanggal DESC, id DESC LIMIT 20');
      const [aduanList] = await pool.query('SELECT * FROM pengaduan ORDER BY tanggal DESC, id DESC LIMIT 15');
      const [pindahList] = await pool.query('SELECT * FROM permohonan_pindah_masuk WHERE tujuan_rw = ? ORDER BY created_at DESC LIMIT 15', [rw]);
      payload.rw = {
        wilayah: { rw, dusun: user.dusun || 'Desa Gunungwangi' },
        rekap_rt: rekapPerRt,
        total_jiwa: rekapPerRt.reduce((acc, x) => acc + Number(x.total_jiwa || 0), 0),
        total_kk: rekapPerRt.reduce((acc, x) => acc + Number(x.total_kk || 0), 0),
        surat_antrean: suratList.map(r => ({ ...r, id: formatPrefixedId(r.id, 'SRT'), tanggal: new Date(r.tanggal).toISOString().split('T')[0] })),
        pengaduan: aduanList.map(r => ({ ...r, id: formatPrefixedId(r.id, 'PGD'), tanggal: new Date(r.tanggal).toISOString().split('T')[0] })),
        pindah_masuk: pindahList
      };
    } else if (role === 'perangkat' || role === 'admin') {
      const [suratList] = await pool.query('SELECT * FROM permohonan_surat ORDER BY tanggal DESC, id DESC LIMIT 25');
      const [aduanList] = await pool.query('SELECT * FROM pengaduan ORDER BY tanggal DESC, id DESC LIMIT 20');
      const [pindahList] = await pool.query('SELECT * FROM permohonan_pindah_masuk ORDER BY created_at DESC LIMIT 20');
      const [pop] = await pool.query("SELECT COUNT(*) AS total, COUNT(DISTINCT `COL 15`) AS total_kk FROM siak_gunungwangi WHERE `COL 1` NOT LIKE '%NIK%'");
      const [umkm] = await pool.query('SELECT COUNT(*) AS total FROM umkm_lapak');
      const [nasabah] = await pool.query('SELECT COUNT(*) AS total FROM bank_sampah_nasabah');
      let usersList = [];
      if (role === 'admin') {
        const [uRows] = await pool.query('SELECT id, username, nama, role, nik, tgl_lahir, rt, rw, dusun, asal_daerah, created_at FROM users ORDER BY id ASC');
        usersList = uRows;
      }
      payload.staff = {
        statistik: {
          penduduk: Number(pop[0]?.total || 0),
          kk: Number(pop[0]?.total_kk || 0),
          surat: suratList.length,
          pengaduan: aduanList.length,
          pindah_masuk: pindahList.length,
          umkm: Number(umkm[0]?.total || 0),
          bank_sampah: Number(nasabah[0]?.total || 0)
        },
        surat_antrean: suratList.map(r => ({ ...r, id: formatPrefixedId(r.id, 'SRT'), tanggal: new Date(r.tanggal).toISOString().split('T')[0] })),
        pengaduan: aduanList.map(r => ({ ...r, id: formatPrefixedId(r.id, 'PGD'), tanggal: new Date(r.tanggal).toISOString().split('T')[0] })),
        pindah_masuk: pindahList,
        users: usersList
      };
    } else if (role === 'warga_luar') {
      const nik = user.nik || user.username;
      const [pindahSaya] = await pool.query('SELECT * FROM permohonan_pindah_masuk WHERE nik = ? ORDER BY created_at DESC', [nik]);
      payload.warga_luar = {
        permohonan_saya: pindahSaya
      };
    }

    res.json({ status: 'success', data: payload });
  } catch (error) {
    console.error('Portal /me error:', error);
    res.status(500).json({ status: 'error', message: 'Gagal memuat data portal mobile.' });
  }
});

// GET & POST - Manajemen Akun Multi-Role (Khusus Akun Master Admin)
router.get('/admin/users', requireAdmin, async (req, res) => {
  try {
    await ensurePortalSchema();
    const [rows] = await pool.query('SELECT id, username, nama, role, nik, tgl_lahir, rt, rw, dusun, asal_daerah, created_at FROM users ORDER BY id ASC');
    res.json({ status: 'success', data: rows });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal memuat daftar akun.' });
  }
});

router.post('/admin/users', requireAdmin, async (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '').trim();
  const nama = String(req.body?.nama || '').trim();
  const role = String(req.body?.role || '').trim();
  const nik = String(req.body?.nik || '').trim() || null;
  const tglLahirRaw = String(req.body?.tgl_lahir || '').trim();
  const rt = String(req.body?.rt || '').trim() || null;
  const rw = String(req.body?.rw || '').trim() || null;
  const dusun = String(req.body?.dusun || '').trim() || null;

  const allowedRoles = ['admin', 'perangkat', 'operator', 'rw', 'rt', 'warga', 'warga_luar'];
  if (!username || !password || !nama || !allowedRoles.includes(role)) {
    return res.status(400).json({ status: 'error', message: 'Username/NIK, password/tanggal lahir, nama, dan role wajib diisi dengan benar.' });
  }

  let tglLahir = null;
  if (tglLahirRaw) {
    const norm = normalizeBirthDate(tglLahirRaw);
    tglLahir = norm ? `${norm.slice(0, 2)}/${norm.slice(2, 4)}/${norm.slice(4, 8)}` : tglLahirRaw;
  }

  try {
    await ensurePortalSchema();
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password, nama, role, nik, tgl_lahir, rt, rw, dusun) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [username, hash, nama, role, nik, tglLahir, rt, rw, dusun]
    );
    res.json({ status: 'success', message: `Akun ${nama} (${role}) berhasil dibuat!`, data: { id: result.insertId, username, nama, role } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ status: 'error', message: 'Username/NIK tersebut sudah terdaftar.' });
    }
    res.status(500).json({ status: 'error', message: 'Gagal membuat akun baru.' });
  }
});

module.exports = router;
