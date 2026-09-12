const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Migrating existing stores...');
  
  // Find Professional plan
  let proPlan = await prisma.plan.findFirst({
    where: { name: "الباقة الاحترافية" }
  });
  
  if (!proPlan) {
    proPlan = await prisma.plan.findFirst({ orderBy: { price: 'desc' } });
  }
  
  if (!proPlan) {
    proPlan = await prisma.plan.create({
      data: {
        name: "الباقة الاحترافية",
        price: 99,
        durationDays: 30,
        features: {}
      }
    });
  }

  const platformSettings = await prisma.platformSetting.findFirst();
  const trialDays = platformSettings?.trialDays || 7;

  // Find stores without a subscription
  const stores = await prisma.store.findMany({
    where: { subscription: null }
  });

  console.log(`Found ${stores.length} stores without a subscription.`);

  for (const store of stores) {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + trialDays);
    
    await prisma.subscription.create({
      data: {
        storeId: store.id,
        planId: proPlan.id,
        status: "TRIAL",
        startDate: new Date(),
        endDate: endDate
      }
    });
    console.log(`Added trial to store ${store.name}`);
  }
  
  console.log('Done!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
