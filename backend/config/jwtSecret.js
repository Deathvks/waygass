const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || !JWT_SECRET.trim()) {
  throw new Error(
    'FATAL: La variable de entorno JWT_SECRET no está definida. Configúrala en backend/.env antes de iniciar el servidor.'
  );
}

module.exports = JWT_SECRET;
