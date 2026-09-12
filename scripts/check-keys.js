const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const settings = await prisma.platformSetting.findFirst();
  console.log("MID: ", `'${settings.kashierMid}'`);
  console.log("Secret (Hash Key): ", `'${settings.kashierSecret}'`);
  console.log("API Key: ", `'${settings.kashierApiKey}'`);
}
run().catch(console.error).finally(() => prisma.$disconnect());
