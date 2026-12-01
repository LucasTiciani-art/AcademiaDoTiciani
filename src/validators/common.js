const { z } = require('zod');

const uuid = z.string().uuid();
const cpf = z.string().regex(/^\d{11}$/, 'CPF deve conter 11 dígitos');
const decimal = z.coerce.number().positive();
const status = z.enum(['ATIVO', 'INATIVO']);

const alunoSchema = z.object({
  nomeCompleto: z.string().trim().min(3),
  cpf,
  email: z.string().email(),
  telefone: z.string().optional(),
  dataNascimento: z.coerce.date(),
  sexo: z.string().optional(),
  endereco: z.string().optional(),
  status
}).partial({ status: true });

const professorSchema = z.object({
  nome: z.string().trim().min(3),
  cpf,
  email: z.string().email(),
  telefone: z.string().optional(),
  especialidade: z.string().trim().min(2),
  cref: z.string().optional(),
  status
}).partial({ status: true });

const planoSchema = z.object({
  nome: z.string().trim().min(2),
  descricao: z.string().optional(),
  valor: decimal,
  duracaoDias: z.coerce.number().int().positive(),
  beneficios: z.array(z.string()).default([]),
  status
}).partial({ status: true });

const matriculaSchema = z.object({
  alunoId: uuid,
  planoId: uuid,
  dataInicio: z.coerce.date().optional()
});

const exercicioSchema = z.object({
  nome: z.string().trim().min(2),
  descricao: z.string().optional(),
  grupoMuscular: z.string().trim().min(2),
  tipoExercicio: z.string().trim().min(2),
  instrucoes: z.string().optional(),
  ativo: z.boolean().optional()
});

const treinoSchema = z.object({
  alunoId: uuid,
  professorId: uuid,
  nome: z.string().trim().min(2),
  descricao: z.string().optional(),
  dataValidade: z.coerce.date().optional(),
  status: z.enum(['ATIVO', 'INATIVO', 'ARQUIVADO']).optional()
});

const treinoExercicioSchema = z.object({
  exercicioId: uuid,
  series: z.coerce.number().int().positive(),
  repeticoes: z.string().trim().min(1),
  carga: z.coerce.number().nonnegative().optional(),
  intervalo: z.coerce.number().int().nonnegative().optional(),
  ordem: z.coerce.number().int().positive(),
  observacoes: z.string().optional()
});

const pagamentoSchema = z.object({
  matriculaId: uuid,
  valor: decimal,
  dataVencimento: z.coerce.date(),
  dataPagamento: z.coerce.date().optional(),
  formaPagamento: z.string().optional(),
  descricao: z.string().optional()
});

const usuarioSchema = z.object({
  nome: z.string().trim().min(3),
  email: z.string().email(),
  senha: z.string().min(8),
  perfil: z.enum(['ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR', 'FINANCEIRO', 'ALUNO']),
  alunoId: uuid.optional(),
  professorId: uuid.optional(),
  status
}).partial({ status: true });

module.exports = {
  uuid, alunoSchema, professorSchema, planoSchema, matriculaSchema,
  exercicioSchema, treinoSchema, treinoExercicioSchema, pagamentoSchema,
  usuarioSchema
};
