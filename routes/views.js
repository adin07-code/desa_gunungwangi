const express = require('express');
const router = express.Router();
const path = require('path');
const { requireAuth, requireAdmin, requireOperatorOrAdmin } = require('../middleware/auth');

// Halaman yang membutuhkan akses Admin
router.get('/admin-berita', requireAdmin, (req, res) => res.sendFile(path.join(__dirname, '../views/berita', 'admin-berita.html')));
router.get('/admin-penduduk', requireOperatorOrAdmin, (req, res) => res.sendFile(path.join(__dirname, '../views', 'admin-penduduk.html')));

// Halaman Berita Publik
router.get('/berita', (req, res) => res.sendFile(path.join(__dirname, '../views/berita', 'berita.html')));

// Halaman Publik Lainnya
const pages = ['penduduk','dashboard','profil','apbdes','lembaga','surat','pengaduan','agenda','login','idm','peta','hukum','info','lapak','arsip','galeri','pembangunan','bumdes','bank-sampah','bansos','musdes','potensi','mobile'];
pages.forEach(page => {
  router.get(`/${page}`, (req, res) => res.sendFile(path.join(__dirname, '../views', `${page}.html`)));
});

router.get('/', (req, res) => res.sendFile(path.join(__dirname, '../views', 'index.html')));

module.exports = router;
