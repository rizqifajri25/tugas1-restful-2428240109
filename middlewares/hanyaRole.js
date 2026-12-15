const { errorHttp } = require('./errorHandler');

// Middleware otorisasi peran — dipasang SETELAH verifyToken.
function hanyaRole(...roleDiizinkan) {
  return (req, res, next) => {
    if (!req.user || !roleDiizinkan.includes(req.user.role)) {
      throw errorHttp(403, 'Akses ditolak: peran Anda tidak diizinkan untuk aksi ini');
    }
    next();
  };
}

module.exports = hanyaRole;
