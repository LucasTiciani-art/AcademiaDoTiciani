const router = require('express').Router();
const createCrudService = require('../services/crudService');
const createCrudController = require('../controllers/crudController');
const validate = require('../middlewares/validate');
const pagination = require('../middlewares/pagination');
const { authenticate, authorize } = require('../middlewares/auth');
const { planoSchema } = require('../validators/common');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

const service = createCrudService('plano');
const controller = createCrudController(service);
router.use(authenticate);

router.post('/', authorize('ADMINISTRADOR'), validate(planoSchema), controller.create);
router.get('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'FINANCEIRO', 'ALUNO'), pagination, controller.list);
router.get('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'FINANCEIRO', 'ALUNO'), controller.getById);
router.put('/:id', authorize('ADMINISTRADOR'), validate(planoSchema.partial()), controller.update);
router.patch('/:id/status', authorize('ADMINISTRADOR'), async (req, res, next) => {
  try {
    if (!['ATIVO', 'INATIVO'].includes(req.body.status)) throw new AppError('Status inválido', 422);
    success(res, await service.update(req.params.id, { status: req.body.status }));
  } catch (err) { next(err); }
});
router.delete('/:id', authorize('ADMINISTRADOR'), async (req, res, next) => {
  try { success(res, await service.update(req.params.id, { status: 'INATIVO' }), 'Plano desativado'); } catch (err) { next(err); }
});

module.exports = router;
