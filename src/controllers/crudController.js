const { success } = require('../utils/responses');

function createCrudController(service) {
  return {
    list: async (req, res, next) => {
      try {
        const where = {};
        if (req.query.status) where.status = req.query.status;
        const result = await service.list(req.pagination, where);
        success(res, result);
      } catch (err) { next(err); }
    },
    getById: async (req, res, next) => {
      try { success(res, await service.getById(req.params.id)); } catch (err) { next(err); }
    },
    create: async (req, res, next) => {
      try { success(res, await service.create(req.body), 'Registro criado com sucesso', 201); } catch (err) { next(err); }
    },
    update: async (req, res, next) => {
      try { success(res, await service.update(req.params.id, req.body)); } catch (err) { next(err); }
    },
    delete: async (req, res, next) => {
      try { await service.delete(req.params.id); res.status(204).send(); } catch (err) { next(err); }
    }
  };
}

module.exports = createCrudController;
