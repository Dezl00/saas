import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "dashboard", "view");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;

  try {
    const [ordersCount, revenueResult, menuItemsCount, categoriesCount, recentOrders] =
      await Promise.all([
        prisma.order.count({ where: { storeId } }),
        prisma.order.aggregate({
          where: { storeId, paymentStatus: "CONFIRMED" },
          _sum: { total: true },
        }),
        prisma.menuItem.count({ where: { storeId } }),
        prisma.category.count({ where: { storeId } }),
        prisma.order.findMany({
          where: { storeId },
          take: 5,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            orderNumber: true,
            customerName: true,
            status: true,
            paymentStatus: true,
            total: true,
            createdAt: true,
          },
        }),
      ]);

    return mobileOk({
      stats: {
        ordersCount,
        totalRevenue: Number(revenueResult._sum.total || 0),
        menuItemsCount,
        categoriesCount,
      },
      recentOrders: recentOrders.map((o) => ({
        ...o,
        total: Number(o.total),
      })),
    });
  } catch (error) {
    console.error("Mobile Store Dashboard Error:", error);
    return mobileError("حدث خطأ أثناء تحميل الإحصائيات", 500);
  }
}
