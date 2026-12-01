const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const pagination = require('../middlewares/pagination');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { usuarioSchema } = require('../validators/common');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

router.use(authenticate, authorize('ADMINISTRADOR'));

router.post('/', validate(usuarioSchema), async (req, res, next) => {
  try {
    const perfil = await prisma.perfil.findUnique({ where: { nome: req.body.perfil } });
    if (!perfil) throw new AppError('Perfil não encontrado', 404);
    const { perfil: nomePerfil, senha, ...dados } = req.body;
    const usuario = await prisma.usuario.create({
      data: { ...dados, senha: await bcrypt.hash(senha, 12), perfilId: perfil.id }
    });
    const { senha: hash, ...seguro } = usuario;
    success(res, seguro, 'Usuário criado com sucesso', 201);
  } catch (err) { next(err); }
});

router.get('/', pagination, async (req, res, next) => {
  try {
    const where = req.query.status ? { status: req.query.status } : {};
    const [items, total] = await prisma.$transaction([
      prisma.usuario.findMany({ where, skip: req.pagination.skip, take: req.pagination.limit, include: { perfil: true }, orderBy: { createdAt: 'desc' } }),
      prisma.usuario.count({ where })
    ]);
    const seguros = items.map(({ senha, ...usuario }) => usuario);
    success(res, { items: seguros, pagination: { ...req.pagination, total } });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const usuario = await prisma.usuario.findUnique({ where: { id: req.params.id }, include: { perfil: true } });
    if (!usuario) throw new AppError('Usuário não encontrado', 404);
    const { senha, ...seguro } = usuario;
    success(res, seguro);
  } catch (err) { next(err); }
});

router.put('/:id', validate(usuarioSchema.partial().omit({ senha: true })), async (req, res, next) => {
  try {
    const dados = { ...req.body };
    if (req.body.perfil) {
      const perfil = await prisma.perfil.findUnique({ where: { nome: req.body.perfil } });
      if (!perfil) throw new AppError('Perfil não encontrado', 404);
      dados.perfilId = perfil.id;
      delete dados.perfil;
    }
    const usuario = await prisma.usuario.update({ where: { id: req.params.id }, data: dados });
    const { senha, ...seguro } = usuario;
    success(res, seguro);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const usuario = await prisma.usuario.update({ where: { id: req.params.id }, data: { status: 'INATIVO' } });
    const { senha, ...seguro } = usuario;
    success(res, seguro, 'Usuário desativado');
  } catch (err) { next(err); }
});

module.exports = router;
