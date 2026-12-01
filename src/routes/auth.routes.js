const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const prisma = require('../config/prisma');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

const loginSchema = z.object({ email: z.string().email(), senha: z.string().min(1) });

router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const usuario = await prisma.usuario.findUnique({ where: { email: req.body.email }, include: { perfil: true } });
    if (!usuario || usuario.status !== 'ATIVO') throw new AppError('E-mail ou senha incorretos', 401);
    if (!(await bcrypt.compare(req.body.senha, usuario.senha))) throw new AppError('E-mail ou senha incorretos', 401);
    const token = jwt.sign(
      { sub: usuario.id, perfil: usuario.perfil.nome },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );
    await prisma.auditoria.create({ data: { usuarioId: usuario.id, acao: 'LOGIN', entidade: 'Usuario', entidadeId: usuario.id } });
    success(res, { token, perfil: usuario.perfil.nome }, 'Login realizado com sucesso');
  } catch (err) { next(err); }
});

router.post('/logout', authenticate, async (req, res) => {
  success(res, {}, 'Logout realizado com sucesso');
});

router.get('/me', authenticate, async (req, res) => {
  const { senha, ...usuario } = req.user;
  success(res, usuario);
});

module.exports = router;
