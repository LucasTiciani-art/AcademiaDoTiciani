const { PrismaClient, PerfilNome } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const perfis = [
    ['ADMINISTRADOR', 'Acesso administrativo completo'],
    ['RECEPCIONISTA', 'Operações de atendimento'],
    ['PROFESSOR', 'Gestão de treinos e consulta de alunos'],
    ['FINANCEIRO', 'Gestão financeira e relatórios'],
    ['ALUNO', 'Acesso aos próprios dados']
  ];
  for (const [nome, descricao] of perfis) {
    await prisma.perfil.upsert({ where: { nome }, update: { descricao }, create: { nome, descricao } });
  }

  const permissoes = [
    ['ALUNOS_GERENCIAR', 'Gerenciar alunos'],
    ['MATRICULAS_GERENCIAR', 'Gerenciar matrículas'],
    ['PAGAMENTOS_GERENCIAR', 'Gerenciar pagamentos'],
    ['TREINOS_GERENCIAR', 'Gerenciar treinos'],
    ['RELATORIOS_CONSULTAR', 'Consultar relatórios']
  ];
  for (const [chave, descricao] of permissoes) {
    await prisma.permissao.upsert({ where: { chave }, update: { descricao }, create: { chave, descricao } });
  }

  const adminPerfil = await prisma.perfil.findUnique({ where: { nome: PerfilNome.ADMINISTRADOR } });
  await prisma.usuario.upsert({
    where: { email: 'admin@academia.local' },
    update: {},
    create: {
      nome: 'Administrador Inicial',
      email: 'admin@academia.local',
      senha: await bcrypt.hash('Trocar@123', 12),
      perfilId: adminPerfil.id
    }
  });

  await prisma.professor.createMany({
    skipDuplicates: true,
    data: [
      { nome: 'Professor Exemplo', cpf: '90000000001', email: 'professor1@academia.local', especialidade: 'Musculação', cref: 'CREF-EXEMPLO-1' },
      { nome: 'Professora Exemplo', cpf: '90000000002', email: 'professor2@academia.local', especialidade: 'Pilates', cref: 'CREF-EXEMPLO-2' }
    ]
  });

  await prisma.aluno.createMany({
    skipDuplicates: true,
    data: [
      { nomeCompleto: 'Aluno Exemplo Um', cpf: '80000000001', email: 'aluno1@academia.local', dataNascimento: new Date('1995-01-10') },
      { nomeCompleto: 'Aluno Exemplo Dois', cpf: '80000000002', email: 'aluno2@academia.local', dataNascimento: new Date('1998-06-20') }
    ]
  });

  await prisma.plano.createMany({
    skipDuplicates: true,
    data: [
      { nome: 'Mensal', descricao: 'Plano mensal', valor: 120, duracaoDias: 30, beneficios: ['Acesso livre'] },
      { nome: 'Trimestral', descricao: 'Plano trimestral', valor: 300, duracaoDias: 90, beneficios: ['Acesso livre', 'Avaliação física'] }
    ]
  });

  await prisma.exercicio.createMany({
    skipDuplicates: true,
    data: [
      { nome: 'Supino reto', grupoMuscular: 'Peito', tipoExercicio: 'Força', instrucoes: 'Executar com carga controlada' },
      { nome: 'Agachamento livre', grupoMuscular: 'Pernas', tipoExercicio: 'Força', instrucoes: 'Manter coluna neutra' }
    ]
  });

  console.log('Seed concluído.');
}

main()
  .catch(err => { console.error(err); process.exit(1); })
  .finally(() => prisma.$disconnect());
