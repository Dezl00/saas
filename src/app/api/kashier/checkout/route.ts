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

    const path = `/?payment=${settings.kashierMid.trim()}-${orderId}-${amount}-${currency}`;
    const hash = crypto.createHmac('sha256', settings.kashierSecret.trim()).update(path).digest('hex');

    const baseUrl = "https://checkout.kashier.io";

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.headers.get("origin") || "https://almenu.pro";
    const merchantRedirect = `${appUrl}/api/kashier/callback`;

    const redirectUrl = `${baseUrl}/?merchantId=${settings.kashierMid}&orderId=${orderId}&amount=${amount}&currency=${currency}&hash=${hash}&mode=${settings.kashierMode}&merchantRedirect=${encodeURIComponent(merchantRedirect)}&metaData=${encodeURIComponent(JSON.stringify({ planId, storeId }))}&display=ar`;

    return NextResponse.json({ url: redirectUrl });

  } catch (error: any) {
    console.error("Kashier checkout error:", error);
    return NextResponse.json({ error: "حدث خطأ داخلي" }, { status: 500 });
  }
}
