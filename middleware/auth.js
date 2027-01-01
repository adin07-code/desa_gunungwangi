function isApiRequest(req) {
  return Boolean(req.originalUrl?.startsWith('/api/') || req.path.startsWith('/api/'));
}

function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  if (isApiRequest(req)) return res.status(401).json({ status: 'error', message: 'Silakan login terlebih dahulu.' });
  res.redirect('/login');
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') return next();
  if (isApiRequest(req)) return res.status(403).json({ status: 'error', message: 'Akses ditolak. Hanya untuk Admin.' });
  res.redirect('/login');
}

function requireOperatorOrAdmin(req, res, next) {
  if (req.session && req.session.user && ['admin', 'operator', 'perangkat'].includes(req.session.user.role)) return next();
  if (isApiRequest(req)) return res.status(403).json({ status: 'error', message: 'Akses ditolak. Membutuhkan akses Admin atau Operator.' });
  res.redirect('/login');
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (req.session && req.session.user && allowedRoles.includes(req.session.user.role)) return next();
    if (isApiRequest(req)) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak untuk peran akun Anda.' });
    }
    res.redirect('/login');
  };
}

module.exports = {
  requireAuth,
  requireAdmin,
  requireOperatorOrAdmin,
  requireRoles
};
