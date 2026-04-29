const { PrismaClient } = require('@prisma/client');

// In serverless environments each function invocation may be a new process.
// We still cache on `global` to reuse connections within the same warm instance,
// but we don't assume the global always exists.
let prisma;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient();
  }
  prisma = global.__prisma;
}

module.exports = prisma;
