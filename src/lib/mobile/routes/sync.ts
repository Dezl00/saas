import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request);
  if ("response" in authResult) return authResult.response;

  const { user, storeId } = authResult;

  try {
    const { searchParams } = new URL(request.url);
    const sinceParam = searchParams.get("since");
    const includeIds = searchParams.get("includeIds") === "1";

    let sinceDate: Date | null = null;
    if (sinceParam) {
      const parsed = new Date(sinceParam);
      if (Number.isNaN(parsed.getTime())) {
        return mobileError("تنسيق since غير صالح", 400);
      }
      sinceDate = parsed;
    }

    // Return the start of the read window so changes during the queries are seen again.
    const serverTime = new Date();
    const updatedFilter = sinceDate ? { gt: sinceDate, lte: serverTime } : undefined;
    const canCatalog = hasPermission({ user }, "catalog", "view");
    const canCategories = hasPermission({ user }, "categories", "view") || canCatalog;
    const canOrders = hasPermission({ user }, "orders", "view");
    const canBranches = hasPermission({ user }, "branches", "view");
    const canDelivery = hasPermission({ user }, "deliveryAreas", "view");
    const canCoupons = hasPermission({ user }, "coupons", "view");
    const canBanners = hasPermission({ user }, "banners", "view");

    const [
      categories,
      menuItems,
      orders,
      branches,
      deliveryAreas,
      coupons,
      banners,
      activeCategoryIds,
      activeItemIds,
    ] = await Promise.all([
      canCategories
        ? prisma.category.findMany({
            where: { storeId, ...(updatedFilter ? { updatedAt: updatedFilter } : {}) },
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              name: true,
              description: true,
              image: true,
              sortOrder: true,
              isActive: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),

      canCatalog
        ? prisma.menuItem.findMany({
            where: { storeId, ...(updatedFilter ? { updatedAt: updatedFilter } : {}) },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: {
              id: true,
              name: true,
              description: true,
              price: true,
              image: true,
              isAvailable: true,
              isFeatured: true,
              sortOrder: true,
              categoryId: true,
              updatedAt: true,
              sizes: { select: { id: true, name: true, price: true } },
              addons: { select: { id: true, name: true, price: true } },
            },
          })
        : Promise.resolve([]),

      canOrders
        ? prisma.order.findMany({
            where: { storeId, ...(updatedFilter ? { updatedAt: updatedFilter } : {}) },
            ...(sinceDate ? {} : { take: 50 }),
            orderBy: { updatedAt: "desc" },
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
          })
        : Promise.resolve([]),

      canBranches
        ? prisma.branch.findMany({
            where: { storeId, ...(updatedFilter ? { updatedAt: updatedFilter } : {}) },
            select: {
              id: true,
              name: true,
              address: true,
              phone: true,
              whatsappNumber: true,
              isActive: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),

      canDelivery
        ? prisma.deliveryArea.findMany({
            where: { storeId, ...(updatedFilter ? { updatedAt: updatedFilter } : {}) },
            select: {
              id: true,
              name: true,
              deliveryFee: true,
              isActive: true,
              governorateId: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),

      canCoupons
        ? prisma.coupon.findMany({
            where: { storeId, ...(updatedFilter ? { updatedAt: updatedFilter } : {}) },
            select: {
              id: true,
              code: true,
              type: true,
              value: true,
              isActive: true,
              usedCount: true,
              usageLimit: true,
              expiresAt: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),

      canBanners
        ? prisma.storeBanner.findMany({
            where: { storeId, ...(updatedFilter ? { updatedAt: updatedFilter } : {}) },
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              image: true,
              title: true,
              link: true,
              sortOrder: true,
              isActive: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),

      // Optional compact ID lists for local SQLite deletion reconciliation (0 extra DB tables)
      includeIds && canCategories
        ? prisma.category.findMany({ where: { storeId }, select: { id: true } })
        : Promise.resolve(null),

      includeIds && canCatalog
        ? prisma.menuItem.findMany({ where: { storeId }, select: { id: true } })
        : Promise.resolve(null),
    ]);

    return mobileOk({
      serverTime: serverTime.toISOString(),
      isDelta: !!sinceDate,
      changes: {
        categories,
        menuItems: menuItems.map((item) => ({
          ...item,
          price: Number(item.price),
          sizes: item.sizes.map((s) => ({ ...s, price: Number(s.price) })),
          addons: item.addons.map((a) => ({ ...a, price: Number(a.price) })),
        })),
        orders: orders.map((o) => ({ ...o, total: Number(o.total) })),
        branches,
        deliveryAreas: deliveryAreas.map((d) => ({
          ...d,
          deliveryFee: Number(d.deliveryFee),
        })),
        coupons: coupons.map((c) => ({ ...c, value: Number(c.value) })),
        banners,
      },
      ...(includeIds
        ? {
            activeIds: {
              categories: activeCategoryIds?.map((c) => c.id) ?? null,
              menuItems: activeItemIds?.map((i) => i.id) ?? null,
            },
          }
        : {}),
    });
  } catch (error) {
    console.error("Mobile Sync Error:", error);
    return mobileError("حدث خطأ أثناء مزامنة البيانات", 500);
  }
}
