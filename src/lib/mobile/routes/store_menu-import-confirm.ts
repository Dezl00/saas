import { prisma } from "@/lib/prisma";
import { checkProductLimit } from "@/lib/limits";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateCatalogCache } from "@/lib/mobile/cache";
import { hasPermission } from "@/lib/permissions";

function parseOptions(value: unknown) {
  if (!value) return [];
  return String(value).split("|").flatMap((entry) => {
    const [name, rawPrice] = entry.split(":");
    const price = Number.parseFloat(rawPrice || "");
    return name?.trim() && Number.isFinite(price) ? [{ name: name.trim(), price }] : [];
  });
}

export async function POST(request: Request) {
  const auth = requireMobileStoreAuth(request);
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const products = Array.isArray(body?.products) ? body.products : [];
  if (!products.length) return mobileError("حدد منتجات للاستيراد", 400);

  try {
    const ids = products.map((item: any) => String(item?.id || "")).filter(Boolean);
    const existing = ids.length
      ? await prisma.menuItem.findMany({ where: { id: { in: ids }, storeId: auth.storeId }, select: { id: true } })
      : [];
    const existingIds = new Set(existing.map((item) => item.id));
    const needsCreate = products.some((item: any) => !existingIds.has(String(item?.id || "")) && item?.name && item?.categoryId);
    const needsUpdate = products.some((item: any) => existingIds.has(String(item?.id || "")));
    if (needsCreate && !hasPermission({ user: auth.user }, "catalog", "create")) return mobileError("ليس لديك صلاحية لإضافة منتجات", 403, "FORBIDDEN");
    if (needsUpdate && !hasPermission({ user: auth.user }, "catalog", "update")) return mobileError("ليس لديك صلاحية لتعديل منتجات", 403, "FORBIDDEN");
    const createCount = products.filter((item: any) => !existingIds.has(String(item?.id || "")) && item?.name && item?.categoryId).length;
    if (createCount) {
      const limit = await checkProductLimit(auth.storeId, createCount);
      if (!limit.allowed) return mobileError(`لا يمكن إضافة ${createCount} صنف؛ المتبقي في باقتك ${Math.max(0, limit.limit - limit.current)}.`, 403, "PLAN_LIMIT_REACHED");
    }

    const categoryIds: string[] = [...new Set<string>(products
      .map((item: any) => String(item?.categoryId || ""))
      .filter((id: string): id is string => id.length > 0))];
    const categories = await prisma.category.findMany({ where: { id: { in: categoryIds }, storeId: auth.storeId }, select: { id: true } });
    const validCategoryIds = new Set(categories.map((category) => category.id));
    const result = await prisma.$transaction(async (tx) => {
      let count = 0;
      for (const item of products) {
        const name = String(item?.name || "").trim();
        const categoryId = String(item?.categoryId || "");
        const price = Number(item?.price);
        if (!name || !validCategoryIds.has(categoryId) || !Number.isFinite(price) || price < 0) continue;
        const data = {
          name,
          description: item.description ? String(item.description) : null,
          price,
          categoryId,
          image: item.image ? String(item.image) : null,
          sortOrder: Number.isInteger(Number(item.sortOrder)) ? Number(item.sortOrder) : 0,
          isAvailable: item.isActive === true,
        };
        const id = String(item.id || "");
        if (existingIds.has(id)) {
          await tx.menuItem.update({
            where: { id },
            data: {
              ...data,
              sizes: { deleteMany: {}, create: parseOptions(item.sizes) },
              addons: { deleteMany: {}, create: parseOptions(item.addons) },
            },
          });
        } else {
          await tx.menuItem.create({
            data: {
              ...data,
              storeId: auth.storeId,
              sizes: { create: parseOptions(item.sizes) },
              addons: { create: parseOptions(item.addons) },
            },
          });
        }
        count++;
      }
      return count;
    });
    invalidateCatalogCache(auth.storeId);
    return mobileOk({ count: result });
  } catch (error) {
    console.error("Mobile Menu Import Confirm Error:", error);
    return mobileError("تعذر حفظ المنتجات المستوردة", 500);
  }
}
