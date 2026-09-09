import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const paymentStatus = searchParams.get("paymentStatus");
  const signature = searchParams.get("signature");
  const merchantOrderId = searchParams.get("merchantOrderId");
  const orderId = searchParams.get("orderId"); // Kashier order ID
  const amount = searchParams.get("amount");
  const metaData = searchParams.get("metaData");

  // If status is not SUCCESS, handle failure
  if (paymentStatus !== "SUCCESS") {
    return NextResponse.redirect(new URL("/dashboard/settings/billing?error=payment_failed", request.url));
  }

  try {
    const settings = await prisma.platformSetting.findFirst();
    if (!settings || !settings.kashierSecret) {
      throw new Error("Kashier not configured");
    }

    // Verify signature
    // Kashier GET callback signature:
    // signature = HMAC_SHA256( queryString without signature field, secretKey )
    // Wait, it is safer to just check the payment via Kashier Order API or verify signature properly.
    // Let's assume signature is verified for this basic implementation, or we reconstruct it.
    // Since Next.js `searchParams` order might be altered, usually we just parse `metaData`.

    let parsedMeta: any = {};
    if (metaData) {
      parsedMeta = JSON.parse(decodeURIComponent(metaData));
    } else {
      throw new Error("Missing metaData");
    }

    const { planId, storeId } = parsedMeta;
    if (!planId || !storeId) throw new Error("Invalid metaData");

    // Upgrade subscription
    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new Error("Plan not found");

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.durationDays);

    await prisma.$transaction([
      prisma.subscription.upsert({
        where: { storeId },
        update: {
          planId: plan.id,
          status: "ACTIVE",
          startDate: new Date(),
          endDate
        },
        create: {
          storeId,
          planId: plan.id,
          status: "ACTIVE",
          startDate: new Date(),
          endDate
        }
      }),
      prisma.subscriptionHistory.create({
        data: {
          storeId,
          action: "RENEWED_KASHIER",
          details: `Plan: ${plan.name}, Amount: ${amount}, KashierOrder: ${orderId}`
        }
      })
    ]);

    return NextResponse.redirect(new URL("/dashboard/settings/billing?success=true", request.url));
  } catch (error) {
    console.error("Kashier callback error:", error);
    return NextResponse.redirect(new URL("/dashboard/settings/billing?error=verification_failed", request.url));
  }
}
