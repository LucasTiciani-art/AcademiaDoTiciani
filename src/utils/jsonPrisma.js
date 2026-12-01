const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const databaseFile = path.resolve(process.cwd(), process.env.JSON_DATABASE_FILE || './database.json');

function readDatabase() {
  if (!fs.existsSync(databaseFile)) fs.writeFileSync(databaseFile, '{}');
  return JSON.parse(fs.readFileSync(databaseFile, 'utf8'));
}

function writeDatabase(database) {
  fs.writeFileSync(databaseFile, JSON.stringify(database, null, 2));
}

function tableName(model) {
  const names = {
    usuario: 'usuario', perfil: 'perfil', permissao: 'permissao', aluno: 'aluno',
    professor: 'professor', plano: 'plano', matricula: 'matricula', exercicio: 'exercicio',
    treino: 'treino', treinoExercicio: 'treinoExercicio', pagamento: 'pagamento',
    frequencia: 'frequencia', auditoria: 'auditoria'
  };
  return names[model] || model;
}

function matches(value, where) {
  if (!where) return true;
  return Object.entries(where).every(([key, condition]) => {
    const actual = value[key];
    if (condition === null || typeof condition !== 'object') return actual === condition;
    if (condition.equals !== undefined) return actual === condition.equals;
    if (condition.contains !== undefined) return String(actual || '').toLowerCase().includes(String(condition.contains).toLowerCase());
    if (condition.gte !== undefined || condition.lte !== undefined || condition.gt !== undefined || condition.lt !== undefined) {
      const left = new Date(actual).getTime();
      if (condition.gte !== undefined && left < new Date(condition.gte).getTime()) return false;
      if (condition.lte !== undefined && left > new Date(condition.lte).getTime()) return false;
      if (condition.gt !== undefined && left <= new Date(condition.gt).getTime()) return false;
      if (condition.lt !== undefined && left >= new Date(condition.lt).getTime()) return false;
      return true;
    }
    if (typeof condition === 'object' && !Array.isArray(condition) && key.endsWith('Id') === false) {
      return Object.entries(condition).every(([nestedKey, nestedValue]) =>
        value[nestedKey] && String(value[nestedKey]) === String(nestedValue));
    }
    return true;
  });
}

function relationName(table) {
  return {
    usuario: 'usuario', perfil: 'perfil', aluno: 'aluno', professor: 'professor',
    plano: 'plano', matricula: 'matricula', pagamento: 'pagamento', frequencia: 'frequencia',
    treino: 'treino', exercicio: 'exercicio'
  }[table];
}

function addRelations(item, include, table) {
  if (!include) return { ...item };
  const database = readDatabase();
  const result = { ...item };
  for (const [relation, enabled] of Object.entries(include)) {
    if (!enabled) continue;
    if (relation === 'perfil') result.perfil = database.perfil?.find(p => p.id === item.perfilId) || null;
    if (relation === 'aluno') result.aluno = database.aluno?.find(a => a.id === item.alunoId) || null;
    if (relation === 'professor') result.professor = database.professor?.find(p => p.id === item.professorId) || null;
    if (relation === 'plano') result.plano = database.plano?.find(p => p.id === item.planoId) || null;
    if (relation === 'matricula') result.matricula = database.matricula?.find(m => m.id === item.matriculaId) || null;
    if (relation === 'pagamentos') result.pagamentos = (database.pagamento || []).filter(p => p.matriculaId === item.id);
    if (relation === 'matriculas') result.matriculas = (database.matricula || []).filter(m => m.alunoId === item.id);
    if (relation === 'frequencias') result.frequencias = (database.frequencia || []).filter(f => f.alunoId === item.id);
    if (relation === 'treinos') result.treinos = (database.treino || []).filter(t => t.alunoId === item.id);
    if (relation === 'exercicios') {
      result.exercicios = (database.treinoExercicio || [])
        .filter(link => link.treinoId === item.id)
        .map(link => ({ ...link, exercicio: (database.exercicio || []).find(e => e.id === link.exercicioId) || null }));
    }
  }
  return result;
}

function modelApi(modelName) {
  const table = tableName(modelName);
  return {
    async findMany(args = {}) {
      const database = readDatabase();
      let rows = (database[table] || []).filter(row => matches(row, args.where));
      if (args.orderBy) {
        const [field, direction] = Object.entries(args.orderBy)[0];
        rows.sort((a, b) => String(a[field] || '').localeCompare(String(b[field] || '')) * (direction === 'desc' ? -1 : 1));
      }
      if (args.skip) rows = rows.slice(args.skip);
      if (args.take) rows = rows.slice(0, args.take);
      return rows.map(row => addRelations(row, args.include, table));
    },
    async findUnique(args) {
      const database = readDatabase();
      const row = (database[table] || []).find(item => Object.entries(args.where).every(([key, value]) => item[key] === value));
      return row ? addRelations(row, args.include, table) : null;
    },
    async findFirst(args = {}) {
      const database = readDatabase();
      const row = (database[table] || []).find(item => matches(item, args.where));
      return row ? addRelations(row, args.include, table) : null;
    },
    async count(args = {}) {
      const database = readDatabase();
      return (database[table] || []).filter(row => matches(row, args.where)).length;
    },
    async create(args) {
      const database = readDatabase();
      database[table] = database[table] || [];
      const now = new Date().toISOString();
      const row = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...args.data };
      database[table].push(row);
      writeDatabase(database);
      return row;
    },
    async createMany(args) {
      const database = readDatabase();
      database[table] = database[table] || [];
      let count = 0;
      for (const data of args.data) {
        if (args.skipDuplicates && database[table].some(row => Object.entries(data).some(([key, value]) =>
          ['cpf', 'email', 'nome', 'chave'].includes(key) && row[key] === value))) continue;
        const now = new Date().toISOString();
        database[table].push({ id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...data });
        count += 1;
      }
      writeDatabase(database);
      return { count };
    },
    async update(args) {
      const database = readDatabase();
      const index = (database[table] || []).findIndex(row => Object.entries(args.where).every(([key, value]) => row[key] === value));
      if (index === -1) throw Object.assign(new Error('Registro não encontrado'), { code: 'P2025' });
      database[table][index] = { ...database[table][index], ...args.data, updatedAt: new Date().toISOString() };
      writeDatabase(database);
      return database[table][index];
    },
    async updateMany(args) {
      const database = readDatabase();
      let count = 0;
      for (let index = 0; index < (database[table] || []).length; index += 1) {
        if (matches(database[table][index], args.where)) {
          database[table][index] = { ...database[table][index], ...args.data, updatedAt: new Date().toISOString() };
          count += 1;
        }
      }
      writeDatabase(database);
      return { count };
    },
    async delete(args) {
      const database = readDatabase();
      const index = (database[table] || []).findIndex(row => Object.entries(args.where).every(([key, value]) => row[key] === value));
      if (index === -1) throw Object.assign(new Error('Registro não encontrado'), { code: 'P2025' });
      const [removed] = database[table].splice(index, 1);
      writeDatabase(database);
      return removed;
    },
    async deleteMany(args = {}) {
      const database = readDatabase();
      const retained = (database[table] || []).filter(row => !matches(row, args.where));
      const count = (database[table] || []).length - retained.length;
      database[table] = retained;
      writeDatabase(database);
      return { count };
    },
    async upsert(args) {
      const database = readDatabase();
      const found = (database[table] || []).find(row => Object.entries(args.where).every(([key, value]) => row[key] === value));
      if (found) return this.update({ where: args.where, data: args.update });
      return this.create({ data: { ...args.where, ...args.create } });
    }
  };
}

const api = {};
for (const model of ['usuario', 'perfil', 'permissao', 'aluno', 'professor', 'plano', 'matricula', 'exercicio', 'treino', 'treinoExercicio', 'pagamento', 'frequencia', 'auditoria']) {
  api[model] = modelApi(model);
}

api.$transaction = async operations => {
  if (Array.isArray(operations)) return Promise.all(operations);
  return operations(api);
};
api.$disconnect = async () => {};

module.exports = api;
