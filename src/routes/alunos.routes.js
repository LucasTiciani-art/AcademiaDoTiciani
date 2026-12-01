const router = require('express').Router();
const prisma = require('../config/prisma');
const createCrudService = require('../services/crudService');
const createCrudController = require('../controllers/crudController');
const validate = require('../middlewares/validate');
const pagination = require('../middlewares/pagination');
const { authenticate, authorize } = require('../middlewares/auth');
const { alunoSchema } = require('../validators/common');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

const service = createCrudService('aluno');
const controller = createCrudController(service);
router.use(authenticate);

router.post('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), validate(alunoSchema), controller.create);
router.get('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR', 'FINANCEIRO'), pagination, async (req, res, next) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.nome) where.nomeCompleto = { contains: req.query.nome, mode: 'insensitive' };
    if (req.query.cpf) where.cpf = req.query.cpf;
    const result = await service.list(req.pagination, where);
    success(res, result);
  } catch (err) { next(err); }
});
router.get('/:id', async (req, res, next) => {
  try {
    if (req.user.perfil.nome === 'ALUNO' && req.user.alunoId !== req.params.id) throw new AppError('Sem permissão', 403);
    const aluno = await service.getById(req.params.id, { matriculas: true, treinos: true, frequencias: true });
    success(res, aluno);
  } catch (err) { next(err); }
});
router.put('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), validate(alunoSchema.partial()), controller.update);
router.patch('/:id/status', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), async (req, res, next) => {
  try {
    if (!['ATIVO', 'INATIVO'].includes(req.body.status)) throw new AppError('Status inválido', 422);
    success(res, await service.update(req.params.id, { status: req.body.status }));
  } catch (err) { next(err); }
});
router.delete('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA'), async (req, res, next) => {
  try { success(res, await service.update(req.params.id, { status: 'INATIVO' }), 'Aluno desativado'); } catch (err) { next(err); }
});

router.get('/:id/matriculas', async (req, res, next) => {
  try {
    if (req.user.perfil.nome === 'ALUNO' && req.user.alunoId !== req.params.id) throw new AppError('Sem permissão', 403);
    success(res, await prisma.matricula.findMany({ where: { alunoId: req.params.id }, include: { plano: true } }));
  } catch (err) { next(err); }
});

router.get('/:id/pagamentos', async (req, res, next) => {
  try {
    if (req.user.perfil.nome === 'ALUNO' && req.user.alunoId !== req.params.id) throw new AppError('Sem permissão', 403);
    const pagamentos = await prisma.pagamento.findMany({
      where: { matricula: { alunoId: req.params.id } },
      include: { matricula: true },
      orderBy: { dataVencimento: 'desc' }
    });
    success(res, pagamentos);
  } catch (err) { next(err); }
});

router.get('/:id/frequencias', async (req, res, next) => {
  try {
    if (req.user.perfil.nome === 'ALUNO' && req.user.alunoId !== req.params.id) throw new AppError('Sem permissão', 403);
    success(res, await prisma.frequencia.findMany({ where: { alunoId: req.params.id }, orderBy: { data: 'desc' } }));
  } catch (err) { next(err); }
});

module.exports = router;
