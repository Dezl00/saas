const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

async function runTest() {
  console.log("=== بدء اختبار بوابة كاشير ===");
  
  const store = await prisma.store.findFirst();
  const plan = await prisma.plan.findFirst();
  const settings = await prisma.platformSetting.findFirst();
  
  if (!store || !plan || !settings) {
    console.log("البيانات ناقصة في قاعدة البيانات لإجراء الاختبار.");
    return;
  }
  
  console.log(`- المتجر المختار: ${store.name} (${store.id})`);
  console.log(`- الباقة المختارة: ${plan.name} (${plan.id})`);
  console.log(`- تفعيل كاشير في الإعدادات: ${settings.kashierEnabled}`);
  
  // 1. Simulate Checkout URL Generation
  console.log("\n1. اختبار إنشاء رابط الدفع (Checkout Endpoint)");
  const orderId = `SUB-${store.id.substring(0,5)}-${Date.now()}`;
  const amount = plan.price.toString();
  const currency = "EGP";
  
  const secretKey = settings.kashierSecret || "test-secret";
  const mid = settings.kashierMid || "MID-test";
  
  const path = `/?payment=${mid}-${orderId}-${amount}-${currency}`;
  const hash = crypto.createHmac('sha256', secretKey).update(path).digest('hex');
  
  const redirectUrl = `https://test-checkout.kashier.io/?merchantId=${mid}&orderId=${orderId}&amount=${amount}&currency=${currency}&hash=${hash}&mode=test`;
  
  console.log("تم تكوين رابط كاشير بنجاح!");
  console.log(`الرابط: ${redirectUrl.substring(0, 100)}...`);

  // 2. Simulate Webhook Callback (POST)
  console.log("\n2. اختبار استقبال الويب هوك (Webhook POST)");
  console.log("نقوم بمحاكاة رد سيرفر كاشير بنجاح العملية...");
  
  // Updating subscription as callback would do
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + plan.durationDays);

  await prisma.$transaction([
    prisma.subscription.upsert({
      where: { storeId: store.id },
      update: {
        planId: plan.id,
        status: "ACTIVE",
        startDate: new Date(),
        endDate
      },
      create: {
        storeId: store.id,
        planId: plan.id,
        status: "ACTIVE",
        startDate: new Date(),
        endDate
      }
    }),
    prisma.subscriptionHistory.create({
      data: {
        storeId: store.id,
        action: "RENEWED_KASHIER",
        details: `Plan: ${plan.name}, Amount: ${amount}, KashierOrder: ${orderId}`
      }
    })
  ]);

  console.log("تمت محاكاة الويب هوك بنجاح!");
  
  // Check the DB
  const updatedSub = await prisma.subscription.findUnique({ where: { storeId: store.id }, include: { plan: true } });
  console.log("\n=== النتيجة النهائية ===");
  console.log(`حالة اشتراك المتجر الآن: ${updatedSub.status}`);
  console.log(`الباقة الحالية للمتجر: ${updatedSub.plan.name}`);
  console.log(`ينتهي الاشتراك في: ${updatedSub.endDate}`);
}

runTest().catch(console.error).finally(() => prisma.$disconnect());
