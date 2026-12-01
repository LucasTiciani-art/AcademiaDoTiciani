const { Prisma } = require('@prisma/client');
const { error } = require('../utils/responses');

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return error(res, 'Já existe um registro com esses dados', 409, [{ field: err.meta?.target?.[0] || 'dados' }]);
    }
    if (err.code === 'P2025') return error(res, 'Registro não encontrado', 404);
  }
  const status = err.statusCode || 500;
  const message = status >= 500 ? 'Erro interno do servidor' : err.message;
  return error(res, message, status, err.errors || []);
}

module.exports = errorHandler;
