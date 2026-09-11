import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const { planId, storeId } = await request.json();

    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) return NextResponse.json({ error: "الباقة غير موجودة" }, { status: 400 });

    const settings = await prisma.platformSetting.findFirst();
    if (!settings || !settings.kashierEnabled || !settings.kashierMid || !settings.kashierSecret) {
      return NextResponse.json({ error: "بوابة الدفع غير مفعلة أو غير مهيأة" }, { status: 400 });
    }

    // Use a shorter order ID (max 32 chars is safer for some gateways)
    const orderId = `SUB-${storeId.substring(0,8)}-${Date.now()}`;
    // Kashier sometimes requires exactly 2 decimal places for amount validation
    const amount = Number(plan.price).toFixed(2);
    const currency = "EGP";

    // Create a Payment Session
    const baseUrl = settings.kashierMode === 'live'
      ? 'https://api.kashier.io/v3/payment/sessions'
      : 'https://test-api.kashier.io/v3/payment/sessions';

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.headers.get("origin") || "https://almenu.pro";
    const merchantRedirect = `${appUrl}/api/kashier/callback`;

    // kashierApiKey = the long secret key starting with efaefd (used for backend authorization)
    // kashierSecret = the short payment api key starting with 9c73ab
    const authSecret = settings.kashierApiKey?.trim() || "";
    const apiKey = settings.kashierSecret?.trim() || "";

    const payload = {
      amount,
      currency,
      merchantOrderId: orderId,
      merchantId: settings.kashierMid.trim(),
      merchantRedirect: merchantRedirect,
      customer: {
        firstName: "Store",
        lastName: storeId.substring(0, 8),
        email: "store@almenu.pro",
        reference: storeId
      },
      metaData: { planId, storeId },
      display: "ar"
    };

    const response = await fetch(baseUrl, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: {
        'Authorization': authSecret,
        'api-key': apiKey,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Kashier API Error:", data);
      return NextResponse.json({ error: "فشل في إنشاء جلسة الدفع، يرجى التحقق من إعدادات المفاتيح." }, { status: 400 });
    }

    const sessionUrl = data?.body?.sessionUrl || data?.sessionUrl;
    if (!sessionUrl) {
      console.error("No sessionUrl returned:", data);
      return NextResponse.json({ error: "رد غير متوقع من بوابة الدفع." }, { status: 500 });
    }

    return NextResponse.json({ url: sessionUrl });

  } catch (error: any) {
    console.error("Kashier checkout error:", error.message);
    return NextResponse.json({ error: "حدث خطأ داخلي" }, { status: 500 });
  }
}
