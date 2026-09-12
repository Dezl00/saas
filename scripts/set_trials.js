const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.subscription.updateMany({
    data: {
      status: 'TRIAL',
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }
  });
  console.log("Updated all stores to TRIAL status to test the UI");
}

main().finally(() => prisma.$disconnect());
