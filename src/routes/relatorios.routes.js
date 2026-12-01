const router = require('express').Router();
const prisma = require('../config/prisma');
const { authenticate, authorize } = require('../middlewares/auth');
const { success } = require('../utils/responses');

router.use(authenticate);

router.get('/alunos', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR'), async (req, res, next) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    success(res, await prisma.aluno.findMany({ where, orderBy: { createdAt: 'desc' } }));
  } catch (err) { next(err); }
});

router.get('/matriculas', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'FINANCEIRO'), async (req, res, next) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.inicio || req.query.fim) where.dataInicio = {
      ...(req.query.inicio ? { gte: new Date(req.query.inicio) } : {}),
      ...(req.query.fim ? { lte: new Date(req.query.fim) } : {})
    };
    success(res, await prisma.matricula.findMany({ where, include: { aluno: true, plano: true }, orderBy: { dataInicio: 'desc' } }));
  } catch (err) { next(err); }
});

router.get('/financeiro', authorize('ADMINISTRADOR', 'FINANCEIRO'), async (req, res, next) => {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.inicio || req.query.fim) where.createdAt = {
      ...(req.query.inicio ? { gte: new Date(req.query.inicio) } : {}),
      ...(req.query.fim ? { lte: new Date(req.query.fim) } : {})
    };
    const pagamentos = await prisma.pagamento.findMany({ where });
    const faturamento = pagamentos.filter(p => p.status === 'PAGO').reduce((total, p) => total + Number(p.valor), 0);
    success(res, { faturamento, quantidade: pagamentos.length, pagamentos });
  } catch (err) { next(err); }
});

router.get('/frequencia', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR'), async (req, res, next) => {
  try {
    const where = {};
    if (req.query.inicio || req.query.fim) where.data = {
      ...(req.query.inicio ? { gte: new Date(req.query.inicio) } : {}),
      ...(req.query.fim ? { lte: new Date(req.query.fim) } : {})
    };
    if (req.query.alunoId) where.alunoId = req.query.alunoId;
    const frequencias = await prisma.frequencia.findMany({ where, include: { aluno: true } });
    const agrupadas = frequencias.reduce((map, item) => {
      map[item.alunoId] = map[item.alunoId] || { aluno: item.aluno, total: 0 };
      map[item.alunoId].total += 1;
      return map;
    }, {});
    success(res, { quantidade: frequencias.length, alunosComMaiorFrequencia: Object.values(agrupadas).sort((a, b) => b.total - a.total).slice(0, 10), frequencias });
  } catch (err) { next(err); }
});

router.get('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'FINANCEIRO'), async (req, res, next) => {
  try {
    const [
      totalAlunos, alunosAtivos, totalProfessores, matriculasAtivas,
      matriculasCanceladas, planosAtivos
    ] = await Promise.all([
      prisma.aluno.count(),
      prisma.aluno.count({ where: { status: 'ATIVO' } }),
      prisma.professor.count({ where: { status: 'ATIVO' } }),
      prisma.matricula.count({ where: { status: 'ATIVA' } }),
      prisma.matricula.count({ where: { status: 'CANCELADA' } }),
      prisma.plano.count({ where: { status: 'ATIVO' } })
    ]);
    await prisma.pagamento.updateMany({ where: { status: 'PENDENTE', dataVencimento: { lt: new Date() } }, data: { status: 'ATRASADO' } });
    const [pagamentosRecebidos, pagamentosPendentes, pagamentosAtrasados] = await Promise.all([
      prisma.pagamento.count({ where: { status: 'PAGO' } }),
      prisma.pagamento.count({ where: { status: 'PENDENTE' } }),
      prisma.pagamento.count({ where: { status: 'ATRASADO' } })
    ]);
    success(res, {
      totalAlunos, alunosAtivos, totalProfessores, matriculasAtivas,
      matriculasCanceladas, planosAtivos, pagamentosRecebidos,
      pagamentosPendentes, pagamentosAtrasados
    });
  } catch (err) { next(err); }
});

module.exports = router;
