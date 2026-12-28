const jwt = require('jsonwebtoken');
const db = require('../models');
const User = db.users;

const JWT_SECRET = require('../config/jwtSecret');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: "Acceso denegado. Token no proporcionado." });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, role, email }
    next();
  } catch (err) {
    res.status(401).json({ error: "Token inválido o expirado." });
  }
};

const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, async () => {
    try {
      const user = await User.findByPk(req.user.id, { attributes: ['id', 'email', 'role'] });
      if (!user || user.email !== req.user.email || user.role !== 'admin') {
        return res.status(403).json({ error: "Acceso denegado. Se requieren permisos de administrador." });
      }
      req.user.role = user.role;
      next();
    } catch (err) {
      return res.status(500).json({ error: "Error verificando permisos de administrador." });
    }
  });
};

module.exports = { verifyToken, verifyAdmin };
