// =====================================================
// Server Express - Desa Gunungwangi
// Backend server yang serve static files & API database
// =====================================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const session = require('express-session');
require('dotenv').config();

const { execFile } = require('child_process');
const { pool, testConnection } = require('./db');
const { ensurePortalSchema } = require('./scripts/portal-schema');
const { ensureDummyDemoData } = require('./scripts/ensure-dummy-demo');
const apiRoutes = require('./routes/api');
const viewRoutes = require('./routes/views');

const app = express();
const PORT = process.env.PORT || 3000;
app.set('trust proxy', 1);

// =====================================================
// Live Reload (Development Only)
// =====================================================
if (process.env.NODE_ENV !== 'production') {
  try {
    const livereload = require('livereload');
    const connectLiveReload = require('connect-livereload');
    const liveReloadServer = livereload.createServer();
    liveReloadServer.watch([path.join(__dirname, 'public'), path.join(__dirname, 'views')]);
    app.use((req, res, next) => {
      // Skip livereload injection for API and static asset routes
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/vendor/') ||
        req.path.startsWith('/css/') ||
        req.path.startsWith('/js/') ||
        req.path.startsWith('/images/') ||
        req.path.startsWith('/bumdes-files/') ||
        req.path.startsWith('/dokumen/')
      ) return next();
      return connectLiveReload()(req, res, next);
    });
    liveReloadServer.server.once("connection", () => {
      setTimeout(() => { liveReloadServer.refresh("/"); }, 100);
    });
    console.log("[DEV] Live Reload enabled.");
  } catch (err) {
    console.log("[DEV] Livereload modules not found, skipping...");
  }
}

// =====================================================
// Middleware
// =====================================================
app.use(helmet({
  contentSecurityPolicy: false // Disabled for now to not break existing inline scripts/styles in views
}));
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'https://desa-gunungwangi.adinnugraha.site,http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Session middleware for auth
app.use(session({
  secret: process.env.SESSION_SECRET || 'desa-gunungwangi-secret-2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Health check endpoint untuk platform hosting (Railway / Render / VPS)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: Math.floor(process.uptime()) });
});

// Cache immutable untuk aset vendor lokal (icon webfont, dsb.) agar tampil instan
app.use('/vendor', express.static(path.join(__dirname, 'public', 'vendor'), {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
}));

// Serve static files (HTML, CSS, JS, Images)
const staticOptions = process.env.NODE_ENV !== 'production' 
  ? { setHeaders: (res) => res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private') } 
  : {};
app.use(express.static(path.join(__dirname, 'public'), staticOptions));

// Serve file dokumen BUMDes (PDF)
app.use('/bumdes-files', express.static(path.join(__dirname, 'bumdes')));

// =====================================================
// Routes Configuration
// =====================================================
app.use('/api', apiRoutes);
app.use('/', viewRoutes);

// Catch-all (di-handle juga oleh viewRoutes, tapi untuk fallback absolute)
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'views', 'index.html')));

// =====================================================
// Start Server
// =====================================================
app.listen(PORT, async () => {
  console.log('');
  console.log('🏘️  ==========================================');
  console.log('    Server Desa Gunungwangi');
  console.log('    ==========================================');
  console.log(`🌐  URL:      http://localhost:${PORT}`);
  console.log(`📦  Database: ${process.env.DB_NAME}`);
  console.log('    ------------------------------------------');
  await testConnection();
  try {
    const [tbl] = await pool.query("SHOW TABLES LIKE 'berita'");
    if (tbl.length === 0) {
      console.log('📦 Tabel utama belum ada — menjalankan setup-cloud-db.js otomatis...');
      await new Promise((resolve) => {
        execFile(process.execPath, [path.join(__dirname, 'scripts', 'setup-cloud-db.js')], { env: process.env }, (err, stdout, stderr) => {
          if (stdout) console.log(stdout);
          if (stderr) console.error(stderr);
          if (err) console.error('⚠️  Auto-setup DB selesai dengan catatan:', err.message);
          else console.log('✅ Auto-setup database Desa Gunungwangi selesai!');
          resolve();
        });
      });
    }
  } catch (err) {
    console.error('⚠️  Cek inisialisasi DB dilewati:', err.message);
  }
  try {
    await ensurePortalSchema();
    console.log('✅ Skema Portal Mobile Multi-Role siap.');
  } catch (err) {
    console.error('⚠️  Migrasi skema portal dilewati:', err.message);
  }
  try {
    await ensureDummyDemoData(pool);
  } catch (err) {
    console.error('⚠️  Sanitasi data dummy dilewati:', err.message);
  }
  console.log('    ==========================================');
  console.log('');
});
