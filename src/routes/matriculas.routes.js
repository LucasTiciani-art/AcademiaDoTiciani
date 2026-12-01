const router = require('express').Router();
const prisma = require('../config/prisma');
const pagination = require('../middlewares/pagination');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { matriculaSchema, uuid } = require('../validators/common');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

router.use(authenticate);

router.post('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), validate(matriculaSchema), async (req, res, next) => {
  try {
    const matricula = await prisma.$transaction(async tx => {
      const aluno = await tx.aluno.findUnique({ where: { id: req.body.alunoId } });
      if (!aluno) throw new AppError('Aluno não encontrado', 404);
      if (aluno.status !== 'ATIVO') throw new AppError('Somente alunos ativos podem matricular-se', 422);
      const plano = await tx.plano.findUnique({ where: { id: req.body.planoId } });
      if (!plano) throw new AppError('Plano não encontrado', 404);
      if (plano.status !== 'ATIVO') throw new AppError('Somente planos ativos podem ser contratados', 422);
      const dataInicio = req.body.dataInicio || new Date();
      const dataTermino = new Date(dataInicio);
      dataTermino.setDate(dataTermino.getDate() + plano.duracaoDias);
      return tx.matricula.create({
        data: { alunoId: aluno.id, planoId: plano.id, dataInicio, dataTermino, valorContratado: plano.valor, status: 'ATIVA' }
      });
    });
    success(res, matricula, 'Matrícula criada com sucesso', 201);
  } catch (err) { next(err); }
});

router.get('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'FINANCEIRO'), pagination, async (req, res, next) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.alunoId) where.alunoId = req.query.alunoId;
    const [items, total] = await prisma.$transaction([
      prisma.matricula.findMany({ where, skip: req.pagination.skip, take: req.pagination.limit, include: { aluno: true, plano: true }, orderBy: { createdAt: 'desc' } }),
      prisma.matricula.count({ where })
    ]);
    success(res, { items, pagination: { ...req.pagination, total } });
  } catch (err) { next(err); }
});

router.get('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'FINANCEIRO', 'ALUNO'), async (req, res, next) => {
  try {
    const matricula = await prisma.matricula.findUnique({ where: { id: req.params.id }, include: { aluno: true, plano: true, pagamentos: true } });
    if (!matricula) throw new AppError('Registro não encontrado', 404);
    if (req.user.perfil.nome === 'ALUNO' && matricula.alunoId !== req.user.alunoId) throw new AppError('Sem permissão', 403);
    success(res, matricula);
  } catch (err) { next(err); }
});

router.put('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), async (req, res, next) => {
  try {
    if (req.body.alunoId || req.body.planoId) throw new AppError('Aluno e plano não podem ser alterados', 422);
    const dados = {};
    if (req.body.dataInicio) dados.dataInicio = new Date(req.body.dataInicio);
    if (req.body.dataTermino) dados.dataTermino = new Date(req.body.dataTermino);
    if (req.body.status) dados.status = req.body.status;
    success(res, await prisma.matricula.update({ where: { id: req.params.id }, data: dados }));
  } catch (err) { next(err); }
});

router.patch('/:id/renovar', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), async (req, res, next) => {
  try {
    const renovada = await prisma.$transaction(async tx => {
      const atual = await tx.matricula.findUnique({ where: { id: req.params.id }, include: { plano: true } });
      if (!atual) throw new AppError('Matrícula não encontrada', 404);
      if (atual.status === 'CANCELADA') throw new AppError('Matrícula cancelada não pode ser renovada', 422);
      if (atual.plano.status !== 'ATIVO') throw new AppError('Plano inativo não pode ser renovado', 422);
      const base = atual.dataTermino > new Date() ? atual.dataTermino : new Date();
      const dataTermino = new Date(base);
      dataTermino.setDate(dataTermino.getDate() + atual.plano.duracaoDias);
      return tx.matricula.update({ where: { id: atual.id }, data: { status: 'ATIVA', dataTermino } });
    });
    success(res, renovada, 'Matrícula renovada com sucesso');
  } catch (err) { next(err); }
});

router.patch('/:id/cancelar', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), async (req, res, next) => {
  try {
    success(res, await prisma.matricula.update({
      where: { id: req.params.id },
      data: { status: 'CANCELADA', dataCancelamento: new Date() }
    }), 'Matrícula cancelada');
  } catch (err) { next(err); }
});

module.exports = router;
