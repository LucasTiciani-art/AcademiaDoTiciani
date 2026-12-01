const router = require('express').Router();
const prisma = require('../config/prisma');
const pagination = require('../middlewares/pagination');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { treinoSchema, treinoExercicioSchema } = require('../validators/common');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

router.use(authenticate);

router.post('/', authorize('ADMINISTRADOR', 'PROFESSOR'), validate(treinoSchema), async (req, res, next) => {
  try {
    success(res, await prisma.treino.create({ data: req.body }), 'Treino criado com sucesso', 201);
  } catch (err) { next(err); }
});

router.get('/', pagination, async (req, res, next) => {
  try {
    const where = {};
    if (req.query.alunoId) where.alunoId = req.query.alunoId;
    if (req.query.professorId) where.professorId = req.query.professorId;
    if (req.query.status) where.status = req.query.status;
    if (req.user.perfil.nome === 'ALUNO') where.alunoId = req.user.alunoId;
    if (req.user.perfil.nome === 'PROFESSOR') where.professorId = req.user.professorId;
    const [items, total] = await prisma.$transaction([
      prisma.treino.findMany({ where, skip: req.pagination.skip, take: req.pagination.limit, include: { aluno: true, professor: true, exercicios: { include: { exercicio: true } } } }),
      prisma.treino.count({ where })
    ]);
    success(res, { items, pagination: { ...req.pagination, total } });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const treino = await prisma.treino.findUnique({ where: { id: req.params.id }, include: { aluno: true, professor: true, exercicios: { include: { exercicio: true }, orderBy: { ordem: 'asc' } } } });
    if (!treino) throw new AppError('Treino não encontrado', 404);
    if (req.user.perfil.nome === 'ALUNO' && treino.alunoId !== req.user.alunoId) throw new AppError('Sem permissão', 403);
    success(res, treino);
  } catch (err) { next(err); }
});

router.put('/:id', authorize('ADMINISTRADOR', 'PROFESSOR'), validate(treinoSchema.partial()), async (req, res, next) => {
  try { success(res, await prisma.treino.update({ where: { id: req.params.id }, data: req.body })); } catch (err) { next(err); }
});

router.delete('/:id', authorize('ADMINISTRADOR', 'PROFESSOR'), async (req, res, next) => {
  try { success(res, await prisma.treino.update({ where: { id: req.params.id }, data: { status: 'ARQUIVADO' } }), 'Treino arquivado'); } catch (err) { next(err); }
});

router.post('/:id/exercicios', authorize('ADMINISTRADOR', 'PROFESSOR'), validate(treinoExercicioSchema), async (req, res, next) => {
  try {
    success(res, await prisma.treinoExercicio.create({ data: { ...req.body, treinoId: req.params.id } }), 'Exercício associado ao treino', 201);
  } catch (err) { next(err); }
});

router.delete('/:id/exercicios/:exercicioId', authorize('ADMINISTRADOR', 'PROFESSOR'), async (req, res, next) => {
  try {
    await prisma.treinoExercicio.deleteMany({ where: { treinoId: req.params.id, exercicioId: req.params.exercicioId } });
    success(res, {}, 'Exercício removido do treino');
  } catch (err) { next(err); }
});

module.exports = router;
