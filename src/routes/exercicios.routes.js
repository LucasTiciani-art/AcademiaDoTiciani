const router = require('express').Router();
const createCrudService = require('../services/crudService');
const createCrudController = require('../controllers/crudController');
const validate = require('../middlewares/validate');
const pagination = require('../middlewares/pagination');
const { authenticate, authorize } = require('../middlewares/auth');
const { exercicioSchema } = require('../validators/common');
const { success } = require('../utils/responses');

const service = createCrudService('exercicio');
const controller = createCrudController(service);
router.use(authenticate);

router.post('/', authorize('ADMINISTRADOR', 'PROFESSOR'), validate(exercicioSchema), controller.create);
router.get('/', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR', 'ALUNO'), pagination, controller.list);
router.get('/:id', authorize('ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR', 'ALUNO'), controller.getById);
router.put('/:id', authorize('ADMINISTRADOR', 'PROFESSOR'), validate(exercicioSchema.partial()), controller.update);
router.delete('/:id', authorize('ADMINISTRADOR', 'PROFESSOR'), async (req, res, next) => {
  try { success(res, await service.update(req.params.id, { ativo: false }), 'Exercício desativado'); } catch (err) { next(err); }
});

module.exports = router;
