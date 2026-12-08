function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ status: 'error', message: 'Silakan login terlebih dahulu.' });
  res.redirect('/login');
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') return next();
  if (req.path.startsWith('/api/')) return res.status(403).json({ status: 'error', message: 'Akses ditolak. Hanya untuk Admin.' });
  res.redirect('/login');
}

function requireOperatorOrAdmin(req, res, next) {
  if (req.session && req.session.user && (req.session.user.role === 'admin' || req.session.user.role === 'operator')) return next();
  if (req.path.startsWith('/api/')) return res.status(403).json({ status: 'error', message: 'Akses ditolak. Membutuhkan akses Admin atau Operator.' });
  res.redirect('/login');
}

module.exports = {
  requireAuth,
  requireAdmin,
  requireOperatorOrAdmin
};
