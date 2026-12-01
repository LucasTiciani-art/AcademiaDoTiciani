const router = require('express').Router();
const prisma = require('../config/prisma');
const pagination = require('../middlewares/pagination');
const { authenticate, authorize } = require('../middlewares/auth');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

router.use(authenticate);

router.post('/entrada', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), async (req, res, next) => {
  try {
    const frequencia = await prisma.$transaction(async tx => {
      const matricula = await tx.matricula.findUnique({ where: { id: req.body.matriculaId }, include: { aluno: true } });
      if (!matricula || matricula.status !== 'ATIVA' || matricula.dataTermino < new Date()) throw new AppError('Aluno não possui matrícula válida', 422);
      const aberta = await tx.frequencia.findFirst({ where: { alunoId: matricula.alunoId, horarioSaida: null } });
      if (aberta) throw new AppError('Já existe uma entrada sem saída registrada', 409);
      const agora = new Date();
      return tx.frequencia.create({ data: { alunoId: matricula.alunoId, matriculaId: matricula.id, data: agora, horarioEntrada: agora } });
    });
    success(res, frequencia, 'Entrada registrada com sucesso', 201);
  } catch (err) { next(err); }
});

router.patch('/:id/saida', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), async (req, res, next) => {
  try {
    const atual = await prisma.frequencia.findUnique({ where: { id: req.params.id } });
    if (!atual) throw new AppError('Frequência não encontrada', 404);
    if (atual.horarioSaida) throw new AppError('Saída já registrada', 409);
    success(res, await prisma.frequencia.update({ where: { id: atual.id }, data: { horarioSaida: new Date() } }), 'Saída registrada');
  } catch (err) { next(err); }
});

router.get('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR', 'FINANCEIRO', 'ALUNO'), pagination, async (req, res, next) => {
  try {
    const where = {};
    if (req.user.perfil.nome === 'ALUNO') where.alunoId = req.user.alunoId;
    if (req.query.alunoId) where.alunoId = req.query.alunoId;
    if (req.query.inicio || req.query.fim) where.data = {
      ...(req.query.inicio ? { gte: new Date(req.query.inicio) } : {}),
      ...(req.query.fim ? { lte: new Date(req.query.fim) } : {})
    };
    const [items, total] = await prisma.$transaction([
      prisma.frequencia.findMany({ where, skip: req.pagination.skip, take: req.pagination.limit, include: { aluno: true, matricula: true }, orderBy: { data: 'desc' } }),
      prisma.frequencia.count({ where })
    ]);
    success(res, { items, pagination: { ...req.pagination, total } });
  } catch (err) { next(err); }
});

router.get('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR'), async (req, res, next) => {
  try {
    const item = await prisma.frequencia.findUnique({ where: { id: req.params.id }, include: { aluno: true, matricula: true } });
    if (!item) throw new AppError('Frequência não encontrada', 404);
    success(res, item);
  } catch (err) { next(err); }
});

module.exports = router;
