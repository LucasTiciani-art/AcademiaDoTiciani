const router = require('express').Router();
const prisma = require('../config/prisma');
const { authenticate, authorize } = require('../middlewares/auth');
const { success } = require('../utils/responses');

router.use(authenticate, authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'FINANCEIRO'));

router.get('/', async (req, res, next) => {
  try {
    await prisma.pagamento.updateMany({ where: { status: 'PENDENTE', dataVencimento: { lt: new Date() } }, data: { status: 'ATRASADO' } });
    const counts = await Promise.all([
      prisma.aluno.count(),
      prisma.aluno.count({ where: { status: 'ATIVO' } }),
      prisma.professor.count(),
      prisma.matricula.count({ where: { status: 'ATIVA' } }),
      prisma.matricula.count({ where: { status: 'CANCELADA' } }),
      prisma.plano.count({ where: { status: 'ATIVO' } }),
      prisma.pagamento.count({ where: { status: 'PAGO' } }),
      prisma.pagamento.count({ where: { status: 'PENDENTE' } }),
      prisma.pagamento.count({ where: { status: 'ATRASADO' } })
    ]);
    success(res, {
      totalAlunos: counts[0], alunosAtivos: counts[1], totalProfessores: counts[2],
      matriculasAtivas: counts[3], matriculasCanceladas: counts[4], planosAtivos: counts[5],
      pagamentosRecebidos: counts[6], pagamentosPendentes: counts[7], pagamentosAtrasados: counts[8]
    });
  } catch (err) { next(err); }
});

module.exports = router;
