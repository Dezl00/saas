import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateCatalogCache } from "@/lib/mobile/cache";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const action = String(body?.action || "");
  const ids: string[] = Array.isArray(body?.ids)
    ? [...new Set<string>((body.ids as unknown[]).map((id) => String(id)).filter((id): id is string => id.length > 0))]
    : [];
  if (!ids.length) return mobileError("حدد صنفًا واحدًا على الأقل", 400);

  const auth = requireMobileStoreAuth(request, "catalog", action === "delete" ? "delete" : "update");
  if ("response" in auth) return auth.response;
  const { storeId } = auth;

  try {
    const items = await prisma.menuItem.findMany({
      where: { id: { in: ids }, storeId },
      select: { id: true },
    });
    if (items.length !== ids.length) return mobileError("بعض الأصناف غير موجودة أو لا تخص متجرك", 404);

    if (action === "delete") {
      await prisma.menuItem.deleteMany({ where: { id: { in: ids }, storeId } });
      invalidateCatalogCache(storeId);
      return mobileOk({ count: ids.length });
    }

    if (action !== "availability" && action !== "category") {
      return mobileError("نوع التعديل الجماعي غير مدعوم", 400);
    }

    const data: Record<string, unknown> = {};
    if (action === "availability") {
      if (typeof body?.isAvailable !== "boolean") return mobileError("حدد حالة التوفر", 400);
      data.isAvailable = body.isAvailable;
    } else {
      const categoryId = String(body?.categoryId || "");
      const category = await prisma.category.findFirst({ where: { id: categoryId, storeId }, select: { id: true } });
      if (!category) return mobileError("القسم المحدد غير صالح", 400);
      data.categoryId = category.id;
    }

    await prisma.menuItem.updateMany({ where: { id: { in: ids }, storeId }, data });
    invalidateCatalogCache(storeId);
    return mobileOk({ count: ids.length });
  } catch (error: any) {
    if (error?.code === "P2003") return mobileError("لا يمكن حذف أصناف مرتبطة بطلبات سابقة", 409);
    console.error("Mobile Items Bulk Error:", error);
    return mobileError("تعذر تطبيق التعديل الجماعي", 500);
  }
}
