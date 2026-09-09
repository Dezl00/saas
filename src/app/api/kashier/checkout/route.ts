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

    const orderId = `SUB-${storeId}-${Date.now()}`;
    const amount = plan.price.toString();
    const currency = "EGP";

    const path = `/?payment=${settings.kashierMid}-${orderId}-${amount}-${currency}`;
    const hash = crypto.createHmac('sha256', settings.kashierSecret).update(path).digest('hex');

    const baseUrl = settings.kashierMode === "live" 
      ? "https://checkout.kashier.io" 
      : "https://test-checkout.kashier.io";

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const successUrl = `${appUrl}/api/kashier/callback?status=success`;
    const failureUrl = `${appUrl}/api/kashier/callback?status=failure`;

    const redirectUrl = `${baseUrl}/?merchantId=${settings.kashierMid}&orderId=${orderId}&amount=${amount}&currency=${currency}&hash=${hash}&mode=${settings.kashierMode}&successUrl=${encodeURIComponent(successUrl)}&failureUrl=${encodeURIComponent(failureUrl)}&metaData=${encodeURIComponent(JSON.stringify({ planId, storeId }))}`;

    return NextResponse.json({ url: redirectUrl });

  } catch (error: any) {
    console.error("Kashier checkout error:", error);
    return NextResponse.json({ error: "حدث خطأ داخلي" }, { status: 500 });
  }
}
