const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const prisma = require('../config/prisma');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new AppError('Não autenticado', 401);
    const token = header.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const usuario = await prisma.usuario.findUnique({
      where: { id: payload.sub },
      include: { perfil: true }
    });
    if (!usuario || usuario.status !== 'ATIVO') throw new AppError('Usuário inválido ou inativo', 401);
    req.user = usuario;
    next();
  } catch (err) {
    next(err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError'
      ? new AppError('Token inválido ou expirado', 401)
      : err);
  }
}

function authorize(...perfis) {
  return (req, res, next) => {
    if (!perfis.includes(req.user.perfil.nome)) {
      return next(new AppError('Sem permissão', 403));
    }
    next();
  };
}

module.exports = { authenticate, authorize };
