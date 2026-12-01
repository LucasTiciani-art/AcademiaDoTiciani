# Academia API

API REST completa para gestão de academia, construída com Node.js, Express, PostgreSQL e Prisma.

## Requisitos

- Node.js 20+
- PostgreSQL 14+
- npm

## Instalação

```bash
npm install
copy .env.example .env
```

Configure `DATABASE_URL` no arquivo `.env`.

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

## Executar testes

```bash
npm test
```

## Endpoints

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`
- Health: `http://localhost:3000/api/health`

## Executar sem PostgreSQL

Para usar o banco persistente em JSON:

1. Configure `.env` com `DATABASE_MODE="json"`.
2. Defina `JSON_DATABASE_FILE="./database.json"`.
3. Execute `npm run dev:json`.

Um exemplo completo está em [.env.json.example](/C:/Users/aluno/Desktop/mel/.env.json.example).

## Administrador inicial

- E-mail: `admin@academia.local`
- Senha: `Trocar@123`

Altere essas credenciais imediatamente em ambientes implantados.

## Segurança

A API usa JWT, bcrypt, Zod, Helmet, CORS, rate limiting e RBAC. Senhas nunca são retornadas nas respostas.
