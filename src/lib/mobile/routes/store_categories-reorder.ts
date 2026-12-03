import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateCatalogCache } from "@/lib/mobile/cache";

export async function POST(request: Request) {
  const auth = requireMobileStoreAuth(request, "categories", "update");
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const ids: string[] = Array.isArray(body?.orderedIds)
    ? body.orderedIds.map(String)
    : [];
  if (!ids.length || new Set(ids).size !== ids.length) return mobileError("ترتيب الأقسام غير صالح", 400);

  try {
    const count = await prisma.category.count({ where: { id: { in: ids }, storeId: auth.storeId } });
    if (count !== ids.length) return mobileError("بعض الأقسام لا تخص متجرك", 404);
    await prisma.$transaction(ids.map((id, sortOrder) => prisma.category.updateMany({
      where: { id, storeId: auth.storeId },
      data: { sortOrder },
    })));
    invalidateCatalogCache(auth.storeId);
    return mobileOk({ orderedIds: ids });
  } catch (error) {
    console.error("Mobile Categories Reorder Error:", error);
    return mobileError("تعذر حفظ ترتيب الأقسام", 500);
  }
}
