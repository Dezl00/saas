import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  try {
    const [usersCount, storesCount, activeStoresCount, ordersCount, pendingPaymentsCount, recentStores] =
      await Promise.all([
        prisma.user.count({ where: { role: "OWNER" } }),
        prisma.store.count(),
        prisma.store.count({ where: { status: "ACTIVE" } }),
        prisma.order.count(),
        prisma.paymentRequest.count({ where: { status: "PENDING" } }),
        prisma.store.findMany({
          take: 10,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            subdomain: true,
            type: true,
            status: true,
            createdAt: true,
            user: { select: { id: true, name: true, email: true } },
            _count: { select: { orders: true } },
          },
        }),
      ]);

    return mobileOk({
      stats: {
        usersCount,
        storesCount,
        activeStoresCount,
        ordersCount,
        pendingPaymentsCount,
      },
      recentStores,
    });
  } catch (error) {
    console.error("Mobile Admin Stats Error:", error);
    return mobileError("حدث خطأ أثناء جلب إحصائيات المنصة", 500);
  }
}
