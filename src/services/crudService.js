const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');

function createCrudService(modelName) {
  const model = prisma[modelName];

  return {
    async list({ skip, limit }, where = {}, orderBy = { createdAt: 'desc' }) {
      const [items, total] = await prisma.$transaction([
        model.findMany({ where, skip, take: limit, orderBy }),
        model.count({ where })
      ]);
      return { items, pagination: { skip, limit, total } };
    },
    async getById(id, include) {
      const item = await model.findUnique({ where: { id }, ...(include ? { include } : {}) });
      if (!item) throw new AppError('Registro não encontrado', 404);
      return item;
    },
    async create(data) {
      return model.create({ data });
    },
    async update(id, data) {
      await this.getById(id);
      return model.update({ where: { id }, data });
    },
    async delete(id) {
      await this.getById(id);
      return model.delete({ where: { id } });
    }
  };
}

module.exports = createCrudService;
