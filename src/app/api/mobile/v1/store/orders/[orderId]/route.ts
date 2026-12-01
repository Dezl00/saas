import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

const VALID_ORDER_STATUSES = new Set([
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "DELIVERED",
  "CANCELLED",
]);
const VALID_PAYMENT_STATUSES = new Set(["PENDING", "CONFIRMED", "FAILED"]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authResult = requireMobileStoreAuth(request, "orders", "view");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;
  const { orderId } = await params;

  try {
    const order = await prisma.order.findFirst({
      where: { id: orderId, storeId },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerPhone: true,
        customerAddress: true,
        notes: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        deliveryType: true,
        subtotal: true,
        discount: true,
        deliveryFee: true,
        total: true,
        createdAt: true,
        updatedAt: true,
        branch: { select: { id: true, name: true } },
        deliveryArea: { select: { id: true, name: true } },
        items: {
          select: {
            id: true,
            name: true,
            quantity: true,
            price: true,
            notes: true,
            selectedSize: true,
            selectedAddons: true,
          },
        },
      },
    });

    if (!order) {
      return mobileError("الطلب غير موجود", 404);
    }

    return mobileOk({
      ...order,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      deliveryFee: Number(order.deliveryFee),
      total: Number(order.total),
      items: order.items.map((item) => ({
        ...item,
        price: Number(item.price),
      })),
    });
  } catch (error) {
    console.error("Mobile Order Detail Error:", error);
    return mobileError("حدث خطأ أثناء جلب تفاصيل الطلب", 500);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authResult = requireMobileStoreAuth(request, "orders", "update");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;
  const { orderId } = await params;

  try {
    const body = await request.json().catch(() => null);
    const status = body?.status;
    const paymentStatus = body?.paymentStatus;

    const data: Record<string, string> = {};
    if (status !== undefined) {
      if (!VALID_ORDER_STATUSES.has(status)) {
        return mobileError("حالة الطلب غير صالحة", 400);
      }
      data.status = status;
    }
    if (paymentStatus !== undefined) {
      if (!VALID_PAYMENT_STATUSES.has(paymentStatus)) {
        return mobileError("حالة الدفع غير صالحة", 400);
      }
      data.paymentStatus = paymentStatus;
    }

    if (Object.keys(data).length === 0) {
      return mobileError("لا توجد بيانات للتحديث", 400);
    }

    const updated = await prisma.order.updateMany({
      where: { id: orderId, storeId },
      data,
    });

    if (updated.count === 0) {
      return mobileError("الطلب غير موجود", 404);
    }

    return mobileOk({ id: orderId, ...data, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Mobile Order Update Error:", error);
    return mobileError("حدث خطأ أثناء تحديث الطلب", 500);
  }
}
