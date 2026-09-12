const crypto = require('crypto');

async function dryRunTest() {
  console.log("=== بدء اختبار بوابة كاشير (محاكاة بدون قاعدة بيانات) ===");
  
  const mockStore = { id: "store_123xyz", name: "Almenu Demo" };
  const mockPlan = { id: "plan_premium", name: "الباقة الاحترافية", price: "500.00", durationDays: 30 };
  const mockSettings = { 
      kashierEnabled: true, 
      kashierMid: "MID-12345-6789", 
      kashierSecret: "9c73ab4d-5ba2-4f0b-8366-e489ee7e82ff"
  };
  
  console.log(`- المتجر المختار: ${mockStore.name}`);
  console.log(`- الباقة المختارة: ${mockPlan.name} (بسعر ${mockPlan.price} ج.م)`);
  
  // 1. Simulate Checkout URL Generation
  console.log("\n1. اختبار إنشاء رابط الدفع (Checkout Endpoint)");
  const orderId = `SUB-${mockStore.id.substring(0,5)}-${Date.now()}`;
  const amount = mockPlan.price;
  const currency = "EGP";
  
  const path = `/?payment=${mockSettings.kashierMid}-${orderId}-${amount}-${currency}`;
  const hash = crypto.createHmac('sha256', mockSettings.kashierSecret).update(path).digest('hex');
  
  const successUrl = encodeURIComponent(`https://almenu.pro/api/kashier/callback?status=success`);
  const failureUrl = encodeURIComponent(`https://almenu.pro/api/kashier/callback?status=failure`);
  const metaData = encodeURIComponent(JSON.stringify({ planId: mockPlan.id, storeId: mockStore.id }));

  const redirectUrl = `https://test-checkout.kashier.io/?merchantId=${mockSettings.kashierMid}&orderId=${orderId}&amount=${amount}&currency=${currency}&hash=${hash}&mode=test&successUrl=${successUrl}&failureUrl=${failureUrl}&metaData=${metaData}`;
  
  console.log("تم تكوين التشفير (Hash) بنجاح:");
  console.log(`Hash: ${hash}`);
  console.log(`\nالرابط النهائي الذي سيتم تحويل العميل إليه:\n${redirectUrl}`);

  // 2. Simulate Webhook
  console.log("\n2. اختبار استقبال إشعار الخادم (Webhook POST Simulation)");
  console.log("محاكاة استلام طلب POST من كاشير...");
  const mockWebhookBody = {
      event: "pay",
      data: {
          paymentStatus: "SUCCESS",
          orderId: orderId,
          amount: amount,
          metaData: JSON.stringify({ planId: mockPlan.id, storeId: mockStore.id })
      }
  };
  
  console.log("البيانات المستلمة من الويب هوك:");
  console.log(JSON.stringify(mockWebhookBody, null, 2));
  
  if (mockWebhookBody.data.paymentStatus === "SUCCESS") {
      const parsedMeta = JSON.parse(mockWebhookBody.data.metaData);
      console.log(`\n✅ تم استخراج الـ StoreID: ${parsedMeta.storeId} والـ PlanID: ${parsedMeta.planId}`);
      console.log(`✅ يتم الآن تحديث قاعدة البيانات لجعل الاشتراك ACTIVE لمدة ${mockPlan.durationDays} يوم...`);
      console.log(`✅ يتم تسجيل المعاملة في SubscriptionHistory برقم كاشير: ${orderId}`);
  }
}

dryRunTest();
