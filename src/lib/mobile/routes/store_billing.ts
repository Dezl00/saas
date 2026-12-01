import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "billing", "view");
  if ("response" in authResult) return authResult.response;

  const [subscription, plans, paymentMethods, paymentRequests] = await Promise.all([
    prisma.subscription.findUnique({
      where: { storeId: authResult.storeId },
      select: {
        id: true,
        status: true,
        startDate: true,
        endDate: true,
        plan: { select: { id: true, name: true, price: true, durationDays: true, features: true } },
      },
    }),
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, description: true, price: true, durationDays: true, features: true },
    }),
    prisma.platformPaymentMethod.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, logo: true, accountInfo: true, instructions: true, qrCode: true },
    }),
    prisma.paymentRequest.findMany({
      where: { storeId: authResult.storeId },
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        amount: true,
        status: true,
        transactionId: true,
        createdAt: true,
        plan: { select: { name: true } },
      },
    }),
  ]);

  return mobileOk({
    subscription: subscription
      ? {
          ...subscription,
          plan: subscription.plan
            ? { ...subscription.plan, price: Number(subscription.plan.price) }
            : null,
        }
      : null,
    plans: plans.map((p) => ({ ...p, price: Number(p.price) })),
    paymentMethods,
    paymentRequests: paymentRequests.map((r) => ({ ...r, amount: Number(r.amount) })),
  });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "billing", "update");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;
  const body = await request.json().catch(() => null);
  const planId = String(body?.planId || "");
  const methodId = String(body?.methodId || "");
  const receiptImage = String(body?.receiptImage || "").trim();
  const transactionId = body?.transactionId ? String(body.transactionId).trim() : null;

  if (!planId || !methodId || !receiptImage) {
    return mobileError("الباقة وطريقة الدفع وصورة الإيصال مطلوبة", 400);
  }

  const [plan, method] = await Promise.all([
    prisma.plan.findFirst({ where: { id: planId, isActive: true }, select: { id: true, price: true } }),
    prisma.platformPaymentMethod.findFirst({ where: { id: methodId, isActive: true }, select: { id: true } }),
  ]);

  if (!plan) return mobileError("الباقة غير موجودة", 404);
  if (!method) return mobileError("طريقة الدفع غير متاحة", 404);

  const reqRecord = await prisma.paymentRequest.create({
    data: {
      storeId,
      planId,
      methodId,
      amount: plan.price,
      receiptImage,
      transactionId,
      status: "PENDING",
    },
    select: { id: true, status: true, amount: true, createdAt: true },
  });

  return mobileOk(
    { paymentRequest: { ...reqRecord, amount: Number(reqRecord.amount) } },
    201
  );
}
