import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const cursor = searchParams.get("cursor");
  const limit = 20;

  const where: any = {};
  if (status === "PENDING" || status === "APPROVED" || status === "REJECTED") {
    where.status = status;
  }

  const requests = await prisma.paymentRequest.findMany({
    where,
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      amount: true,
      receiptImage: true,
      transactionId: true,
      status: true,
      createdAt: true,
      store: { select: { id: true, name: true, subdomain: true } },
      plan: { select: { id: true, name: true, durationDays: true } },
      method: { select: { id: true, name: true } },
    },
  });

  const hasMore = requests.length > limit;
  const items = hasMore ? requests.slice(0, limit) : requests;

  return mobileOk({
    requests: items.map((r) => ({ ...r, amount: Number(r.amount) })),
    nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
    hasMore,
  });
}

export async function PATCH(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  const status = body?.status;

  if (!id || (status !== "APPROVED" && status !== "REJECTED")) {
    return mobileError("معرف الطلب والحالة (APPROVED/REJECTED) مطلوبان", 400);
  }

  const paymentReq = await prisma.paymentRequest.findUnique({
    where: { id },
    select: {
      id: true,
      storeId: true,
      planId: true,
      status: true,
      plan: { select: { id: true, name: true, durationDays: true } },
    },
  });

  if (!paymentReq) return mobileError("طلب الدفع غير موجود", 404);
  if (paymentReq.status !== "PENDING") {
    return mobileError("تمت معالجة هذا الطلب مسبقاً", 409);
  }

  const processed = await prisma.$transaction(async (tx) => {
    const claimed = await tx.paymentRequest.updateMany({
      where: { id, status: "PENDING" },
      data: {
        status,
        reviewedBy: authResult.user.id,
        reviewedAt: new Date(),
      },
    });

    if (claimed.count === 0) return false;

    if (status === "APPROVED") {
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + paymentReq.plan.durationDays);

      await tx.subscription.upsert({
        where: { storeId: paymentReq.storeId },
        update: {
          planId: paymentReq.planId,
          status: "ACTIVE",
          startDate,
          endDate,
        },
        create: {
          storeId: paymentReq.storeId,
          planId: paymentReq.planId,
          status: "ACTIVE",
          startDate,
          endDate,
        },
      });

      await tx.subscriptionHistory.create({
        data: {
          storeId: paymentReq.storeId,
          action: "PAYMENT_APPROVED",
          details: `تم تفعيل باقة ${paymentReq.plan.name} لمدة ${paymentReq.plan.durationDays} يوم`,
        },
      });

      await tx.notification.create({
        data: {
          storeId: paymentReq.storeId,
          title: "تأكيد الدفع والتفعيل",
          message: `تم مراجعة إيصال الدفع بنجاح. تم تفعيل باقتك (${paymentReq.plan.name}).`,
          type: "BILLING",
        },
      });
    } else {
      await tx.subscriptionHistory.create({
        data: {
          storeId: paymentReq.storeId,
          action: "PAYMENT_REJECTED",
          details: `تم رفض إيصال الدفع لطلب رقم ${id}`,
        },
      });

      await tx.notification.create({
        data: {
          storeId: paymentReq.storeId,
          title: "فشل تأكيد الدفع",
          message: "عذراً، تم رفض إيصال الدفع الخاص بك. يرجى مراجعة الدعم.",
          type: "BILLING",
        },
      });
    }
    return true;
  });

  if (!processed) return mobileError("تمت معالجة هذا الطلب مسبقاً", 409);
  return mobileOk({ id, status });
}
