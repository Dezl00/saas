import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";
import { issueMobileTokenPair } from "@/lib/mobile/jwt";
import { invalidateStoreInfoCache } from "@/lib/mobile/cache";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim();
  const limitParam = parseInt(searchParams.get("limit") || "20", 10);
  const limit = Math.min(Math.max(Number.isNaN(limitParam) ? 20 : limitParam, 1), 50);

  const where: any = {};
  if (status === "ACTIVE" || status === "SUSPENDED" || status === "DELETED") {
    where.status = status;
  }
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { subdomain: { contains: q, mode: "insensitive" } },
    ];
  }

  const stores = await prisma.store.findMany({
    where,
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      name: true,
      subdomain: true,
      type: true,
      status: true,
      showWatermark: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true, phone: true } },
      subscription: {
        select: {
          status: true,
          endDate: true,
          plan: { select: { id: true, name: true } },
        },
      },
      _count: { select: { orders: true, menuItems: true } },
    },
  });

  const hasMore = stores.length > limit;
  const items = hasMore ? stores.slice(0, limit) : stores;

  return mobileOk({
    stores: items,
    nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
    hasMore,
  });
}

export async function PATCH(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف المتجر مطلوب", 400);

  const data: Record<string, unknown> = {};
  if (body?.status === "ACTIVE" || body?.status === "SUSPENDED" || body?.status === "DELETED") {
    data.status = body.status;
  }
  if (body?.showWatermark !== undefined) {
    data.showWatermark = !!body.showWatermark;
  }

  if (Object.keys(data).length > 0) {
    const store = await prisma.store.update({
      where: { id },
      data,
      select: { id: true, subdomain: true },
    });
    invalidateStoreInfoCache(store.subdomain);
  }

  if (body?.planId) {
    const plan = await prisma.plan.findUnique({
      where: { id: String(body.planId) },
      select: { id: true, durationDays: true, name: true },
    });
    if (!plan) return mobileError("الباقة غير موجودة", 404);

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.durationDays);

    await prisma.subscription.upsert({
      where: { storeId: id },
      update: { planId: plan.id, status: "ACTIVE", startDate, endDate },
      create: { storeId: id, planId: plan.id, status: "ACTIVE", startDate, endDate },
    });
  }

  return mobileOk({ id, updated: true });
}

/**
 * Admin impersonate / exit impersonation for mobile tokens
 */
export async function POST(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const storeId = body?.storeId ? String(body.storeId) : null;

  if (storeId) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true },
    });
    if (!store) return mobileError("المتجر غير موجود", 404);
  }

  const tokens = issueMobileTokenPair({
    sub: authResult.user.id,
    role: "ADMIN",
    storeId: null,
    staffId: null,
    staffPermissions: null,
    impersonatingStoreId: storeId,
  });

  return mobileOk({ ...tokens, impersonatingStoreId: storeId });
}
