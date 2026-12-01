const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.3',
    info: { title: 'Academia API', version: '1.0.0', description: 'API REST para gestão de academia' },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: [],
  paths: {
    '/auth/login': { post: { tags: ['Autenticação'], summary: 'Autenticar usuário', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string', format: 'email' }, senha: { type: 'string' } }, required: ['email', 'senha'] } } } }, responses: { 200: { description: 'Login realizado' }, 401: { description: 'Credenciais inválidas' } } } },
    '/auth/logout': { post: { security: [{ bearerAuth: [] }], summary: 'Efetuar logout', responses: { 200: { description: 'Logout realizado' } } } },
    '/auth/me': { get: { security: [{ bearerAuth: [] }], summary: 'Consultar usuário autenticado', responses: { 200: { description: 'Usuário autenticado' } } } },
    '/alunos': { get: { tags: ['Alunos'], summary: 'Listar alunos', responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Alunos'], summary: 'Cadastrar aluno', responses: { 201: { description: 'Aluno criado' }, 422: { description: 'Dados inválidos' } } } },
    '/alunos/{id}': { get: { tags: ['Alunos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Aluno encontrado' }, 404: { description: 'Não encontrado' } } }, put: { tags: ['Alunos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Aluno atualizado' } } } },
    '/alunos/{id}/status': { patch: { tags: ['Alunos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Status atualizado' } } } },
    '/alunos/{id}/matriculas': { get: { tags: ['Alunos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Histórico de matrículas' } } } },
    '/alunos/{id}/pagamentos': { get: { tags: ['Alunos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Histórico financeiro' } } } },
    '/alunos/{id}/frequencias': { get: { tags: ['Alunos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Histórico de frequência' } } } },
    '/professores': { get: { tags: ['Professores'], summary: 'Listar professores', responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Professores'], summary: 'Cadastrar professor', responses: { 201: { description: 'Professor criado' } } } },
    '/planos': { get: { tags: ['Planos'], summary: 'Listar planos', responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Planos'], summary: 'Cadastrar plano', responses: { 201: { description: 'Plano criado' } } } },
    '/matriculas': { get: { tags: ['Matrículas'], summary: 'Listar matrículas', responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Matrículas'], summary: 'Criar matrícula', responses: { 201: { description: 'Matrícula criada' }, 422: { description: 'Aluno ou plano inválido' } } } },
    '/matriculas/{id}/renovar': { patch: { tags: ['Matrículas'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Matrícula renovada' } } } },
    '/matriculas/{id}/cancelar': { patch: { tags: ['Matrículas'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Matrícula cancelada' } } } },
    '/exercicios': { get: { tags: ['Exercícios'], responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Exercícios'], responses: { 201: { description: 'Exercício criado' } } } },
    '/treinos': { get: { tags: ['Treinos'], responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Treinos'], responses: { 201: { description: 'Treino criado' } } } },
    '/treinos/{id}/exercicios': { post: { tags: ['Treinos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 201: { description: 'Exercício associado' } } } },
    '/pagamentos': { get: { tags: ['Pagamentos'], responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Pagamentos'], responses: { 201: { description: 'Pagamento registrado' } } } },
    '/pagamentos/{id}/confirmar': { patch: { tags: ['Pagamentos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Pagamento confirmado' } } } },
    '/pagamentos/{id}/estornar': { patch: { tags: ['Pagamentos'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Pagamento estornado' } } } },
    '/frequencias/entrada': { post: { tags: ['Frequência'], responses: { 201: { description: 'Entrada registrada' }, 409: { description: 'Entrada já aberta' } } } },
    '/frequencias/{id}/saida': { patch: { tags: ['Frequência'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Saída registrada' } } } },
    '/frequencias': { get: { tags: ['Frequência'], responses: { 200: { description: 'Histórico paginado' } } } },
    '/usuarios': { get: { tags: ['Usuários'], responses: { 200: { description: 'Lista paginada' } } }, post: { tags: ['Usuários'], responses: { 201: { description: 'Usuário criado' } } } },
    '/dashboard': { get: { tags: ['Dashboard'], responses: { 200: { description: 'Indicadores gerais' } } } },
    '/relatorios/alunos': { get: { tags: ['Relatórios'], responses: { 200: { description: 'Relatório de alunos' } } } },
    '/relatorios/matriculas': { get: { tags: ['Relatórios'], responses: { 200: { description: 'Relatório de matrículas' } } } },
    '/relatorios/financeiro': { get: { tags: ['Relatórios'], responses: { 200: { description: 'Relatório financeiro' } } } },
    '/relatorios/frequencia': { get: { tags: ['Relatórios'], responses: { 200: { description: 'Relatório de frequência' } } } }
  }
};

module.exports = swaggerJsdoc(options);
