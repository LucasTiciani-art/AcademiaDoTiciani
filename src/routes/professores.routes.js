const router = require('express').Router();
const createCrudService = require('../services/crudService');
const createCrudController = require('../controllers/crudController');
const validate = require('../middlewares/validate');
const pagination = require('../middlewares/pagination');
const { authenticate, authorize } = require('../middlewares/auth');
const { professorSchema } = require('../validators/common');
const { success } = require('../utils/responses');
const AppError = require('../utils/AppError');

const service = createCrudService('professor');
const controller = createCrudController(service);
router.use(authenticate);

router.post('/', authorize('ADMINISTRADOR'), validate(professorSchema), controller.create);
router.get('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR'), pagination, controller.list);
router.get('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR'), controller.getById);
router.put('/:id', authorize('ADMINISTRADOR'), validate(professorSchema.partial()), controller.update);
router.patch('/:id/status', authorize('ADMINISTRADOR'), async (req, res, next) => {
  try {
    if (!['ATIVO', 'INATIVO'].includes(req.body.status)) throw new AppError('Status inválido', 422);
    success(res, await service.update(req.params.id, { status: req.body.status }));
  } catch (err) { next(err); }
});
router.delete('/:id', authorize('ADMINISTRADOR'), async (req, res, next) => {
  try { success(res, await service.update(req.params.id, { status: 'INATIVO' }), 'Professor desativado'); } catch (err) { next(err); }
});

module.exports = router;
