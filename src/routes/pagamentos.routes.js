const router = require('express').Router();
const prisma = require('../config/prisma');
const pagination = require('../middlewares/pagination');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { pagamentoSchema } = require('../validators/common');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

router.use(authenticate);

router.post('/', authorize('ADMINISTRADOR', 'FINANCEIRO'), validate(pagamentoSchema), async (req, res, next) => {
  try {
    const pagamento = await prisma.$transaction(async tx => {
      const matricula = await tx.matricula.findUnique({ where: { id: req.body.matriculaId } });
      if (!matricula) throw new AppError('Matrícula não encontrada', 404);
      const status = req.body.dataPagamento ? 'PAGO' : (new Date(req.body.dataVencimento) < new Date() ? 'ATRASADO' : 'PENDENTE');
      const criado = await tx.pagamento.create({ data: { ...req.body, status } });
      await tx.auditoria.create({ data: { usuarioId: req.user.id, acao: 'CRIAR', entidade: 'Pagamento', entidadeId: criado.id, detalhes: { matriculaId: matricula.id } } });
      return criado;
    });
    success(res, pagamento, 'Pagamento registrado com sucesso', 201);
  } catch (err) { next(err); }
});

router.get('/', authorize('ADMINISTRADOR', 'FINANCEIRO'), pagination, async (req, res, next) => {
  try {
    await prisma.pagamento.updateMany({ where: { status: 'PENDENTE', dataVencimento: { lt: new Date() } }, data: { status: 'ATRASADO' } });
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.matriculaId) where.matriculaId = req.query.matriculaId;
    const [items, total] = await prisma.$transaction([
      prisma.pagamento.findMany({ where, skip: req.pagination.skip, take: req.pagination.limit, include: { matricula: { include: { aluno: true, plano: true } } }, orderBy: { dataVencimento: 'desc' } }),
      prisma.pagamento.count({ where })
    ]);
    success(res, { items, pagination: { ...req.pagination, total } });
  } catch (err) { next(err); }
});

router.get('/:id', authorize('ADMINISTRADOR', 'FINANCEIRO', 'ALUNO'), async (req, res, next) => {
  try {
    const pagamento = await prisma.pagamento.findUnique({ where: { id: req.params.id }, include: { matricula: { include: { aluno: true } } } });
    if (!pagamento) throw new AppError('Pagamento não encontrado', 404);
    if (req.user.perfil.nome === 'ALUNO' && pagamento.matricula.alunoId !== req.user.alunoId) throw new AppError('Sem permissão', 403);
    success(res, pagamento);
  } catch (err) { next(err); }
});

router.get('/aluno-placeholder', (req, res) => res.status(404).send());

router.patch('/:id/confirmar', authorize('ADMINISTRADOR', 'FINANCEIRO'), async (req, res, next) => {
  try {
    const pagamento = await prisma.$transaction(async tx => {
      const atual = await tx.pagamento.findUnique({ where: { id: req.params.id } });
      if (!atual) throw new AppError('Pagamento não encontrado', 404);
      if (atual.status === 'ESTORNADO') throw new AppError('Pagamento estornado não pode ser confirmado', 422);
      const confirmado = await tx.pagamento.update({ where: { id: atual.id }, data: { status: 'PAGO', dataPagamento: req.body.dataPagamento ? new Date(req.body.dataPagamento) : new Date(), formaPagamento: req.body.formaPagamento || atual.formaPagamento } });
      await tx.auditoria.create({ data: { usuarioId: req.user.id, acao: 'CONFIRMAR', entidade: 'Pagamento', entidadeId: atual.id } });
      return confirmado;
    });
    success(res, pagamento, 'Pagamento confirmado');
  } catch (err) { next(err); }
});

router.patch('/:id/estornar', authorize('ADMINISTRADOR', 'FINANCEIRO'), async (req, res, next) => {
  try {
    const pagamento = await prisma.$transaction(async tx => {
      const atual = await tx.pagamento.findUnique({ where: { id: req.params.id } });
      if (!atual) throw new AppError('Pagamento não encontrado', 404);
      if (atual.status === 'ESTORNADO') throw new AppError('Pagamento já estornado', 409);
      const estorno = await tx.pagamento.update({ where: { id: atual.id }, data: { status: 'ESTORNADO', identificadorEstorno: req.body.identificadorEstorno || `EST-${atual.id}` } });
      await tx.auditoria.create({ data: { usuarioId: req.user.id, acao: 'ESTORNAR', entidade: 'Pagamento', entidadeId: atual.id, detalhes: { identificadorEstorno: estorno.identificadorEstorno } } });
      return estorno;
    });
    success(res, pagamento, 'Pagamento estornado');
  } catch (err) { next(err); }
});

module.exports = router;
