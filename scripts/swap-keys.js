const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function swapKeys() {
  try {
    const settings = await prisma.platformSetting.findFirst();
    
    if (!settings) {
      console.log("No settings found in DB.");
      return;
    }

    const currentApiKey = settings.kashierApiKey;
    const currentSecret = settings.kashierSecret;

    console.log("Current API Key:", currentApiKey);
    console.log("Current Secret Key:", currentSecret);

    // Swap them
    await prisma.platformSetting.update({
      where: { id: settings.id },
      data: {
        kashierApiKey: currentSecret,
        kashierSecret: currentApiKey
      }
    });

    console.log("Keys have been successfully swapped in the database!");
  } catch (error) {
    console.error("Database error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

swapKeys();
