let prisma;

if (process.env.DATABASE_MODE === 'json') {
  prisma = require('../utils/jsonPrisma');
} else {
  const { PrismaClient } = require('@prisma/client');
  prisma = new PrismaClient();
}

module.exports = prisma;
