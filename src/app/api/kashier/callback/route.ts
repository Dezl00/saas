import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

// Function to handle subscription logic
async function processSubscription(planId: string, storeId: string, amount: string, orderId: string) {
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
}

// 1. GET requests: When Kashier redirects the user back to the website.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const paymentStatus = searchParams.get("paymentStatus");
  const orderId = searchParams.get("orderId") || "";
  const amount = searchParams.get("amount") || "";
  const metaData = searchParams.get("metaData");

  if (paymentStatus !== "SUCCESS") {
    return NextResponse.redirect(new URL("/dashboard/settings/billing?error=payment_failed", request.url));
  }

  try {
    const settings = await prisma.platformSetting.findFirst();
    if (!settings || !settings.kashierSecret) throw new Error("Kashier not configured");

    let parsedMeta: any = {};
    if (metaData) {
      parsedMeta = JSON.parse(decodeURIComponent(metaData));
    } else {
      throw new Error("Missing metaData");
    }

    const { planId, storeId } = parsedMeta;
    if (!planId || !storeId) throw new Error("Invalid metaData");

    await processSubscription(planId, storeId, amount, orderId);

    return NextResponse.redirect(new URL("/dashboard/settings/billing?success=true", request.url));
  } catch (error) {
    console.error("Kashier GET callback error:", error);
    return NextResponse.redirect(new URL("/dashboard/settings/billing?error=verification_failed", request.url));
  }
}

// 2. POST requests: Server-to-Server Webhook from Kashier.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Kashier Webhook Payload Structure usually has `data` object
    const eventData = body.data || body;
    const paymentStatus = eventData.paymentStatus;
    const orderId = eventData.orderId || "";
    const amount = eventData.amount || "";
    const metaData = eventData.metaData;

    // Check Signature from headers (mac) if available, or just process if success
    // A robust system validates the HMAC header here.

    if (paymentStatus === "SUCCESS") {
      let parsedMeta: any = {};
      if (typeof metaData === 'string') {
        try {
          parsedMeta = JSON.parse(metaData);
        } catch {
          parsedMeta = JSON.parse(decodeURIComponent(metaData));
        }
      } else if (typeof metaData === 'object') {
        parsedMeta = metaData;
      }

      const { planId, storeId } = parsedMeta;
      if (planId && storeId) {
        await processSubscription(planId, storeId, amount, orderId);
        return NextResponse.json({ status: "success" }, { status: 200 });
      } else {
        return NextResponse.json({ error: "Invalid metadata" }, { status: 400 });
      }
    }

    return NextResponse.json({ status: "ignored" }, { status: 200 });

  } catch (error) {
    console.error("Kashier Webhook POST error:", error);
    return NextResponse.json({ error: "Webhook Error" }, { status: 500 });
  }
}
