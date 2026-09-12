const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    const settings = {
      kashierMid: "MID-48707-76",
      kashierApiKey: "efaefd9b7950f8f294ad7be05a36bc60$dcce63672520dba0e8118901454a1ea48b3f5534193dba88f61c9db675616249693e745a9872f6770b1b340b2a68dae4",
      kashierSecret: "9c73ab4d-5ba2-4f0b-8366-e489ee7e82ff",
      kashierMode: "test"
    };

    const amount = "350.00";
    const currency = "EGP";
    const orderId = `SUB-${Date.now()}`;
    const mid = settings.kashierMid.trim();
    
    // In our DB (after swapping): 
    // kashierApiKey has the LONG secret key (efaefd...)
    // kashierSecret has the SHORT payment API key (9c73ab...)
    const secretKey = settings.kashierApiKey.trim(); 
    const apiKey = settings.kashierSecret.trim();

    console.log("Using Secret Key:", secretKey.substring(0, 10) + "...");
    console.log("Using API Key:", apiKey);

    const url = settings.kashierMode === 'live' 
      ? 'https://api.kashier.io/v3/payment/sessions'
      : 'https://test-api.kashier.io/v3/payment/sessions';

    const payload = {
      amount,
      currency,
      merchantOrderId: orderId,
      merchantId: mid,
      merchantRedirect: "https://almenu.pro/api/kashier/callback",
      customer: {
        firstName: "Test",
        lastName: "User",
        email: "test@almenu.pro",
        reference: "CUST-123"
      },
      metaData: { test: "yes" }
    };

    console.log("Payload:", payload);

    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: {
        'Authorization': secretKey,
        'api-key': apiKey,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    if (!response.ok) {
      console.error(response.status, data);
    } else {
      console.log("Success!");
      console.log("Full data:", JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.error("Error creating session:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

run();
