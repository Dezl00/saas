import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

const VALID_STATUSES = new Set([
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "DELIVERED",
  "CANCELLED",
]);

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "orders", "view");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const cursor = searchParams.get("cursor");
    const limitParam = parseInt(searchParams.get("limit") || "20", 10);
    const limit = Math.min(Math.max(Number.isNaN(limitParam) ? 20 : limitParam, 1), 50);

    const where: any = { storeId };
    if (status && VALID_STATUSES.has(status)) {
      where.status = status;
    }

    const orders = await prisma.order.findMany({
      where,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerPhone: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        deliveryType: true,
        total: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const hasMore = orders.length > limit;
    const items = hasMore ? orders.slice(0, limit) : orders;
    const nextCursor = hasMore ? items[items.length - 1]?.id ?? null : null;

    return mobileOk({
      orders: items.map((o) => ({ ...o, total: Number(o.total) })),
      nextCursor,
      hasMore,
    });
  } catch (error) {
    console.error("Mobile Orders GET Error:", error);
    return mobileError("حدث خطأ أثناء جلب الطلبات", 500);
  }
}
