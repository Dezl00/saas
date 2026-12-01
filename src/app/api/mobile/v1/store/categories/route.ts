import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateCatalogCache } from "@/lib/mobile/cache";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "categories", "view");
  if ("response" in authResult) return authResult.response;

  try {
    const categories = await prisma.category.findMany({
      where: { storeId: authResult.storeId },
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
    });
    return mobileOk({ categories });
  } catch (error) {
    console.error("Mobile Categories GET Error:", error);
    return mobileError("حدث خطأ أثناء جلب الأقسام", 500);
  }
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "categories", "create");
  if ("response" in authResult) return authResult.response;

  try {
    const body = await request.json().catch(() => null);
    const name = String(body?.name || "").trim();
    if (!name) return mobileError("اسم القسم مطلوب", 400);

    const category = await prisma.category.create({
      data: {
        storeId: authResult.storeId,
        name,
        description: body?.description ? String(body.description) : null,
        image: body?.image ? String(body.image) : null,
        sortOrder: typeof body?.sortOrder === "number" ? body.sortOrder : 0,
        isActive: body?.isActive !== undefined ? !!body.isActive : true,
      },
      select: {
        id: true,
        name: true,
        description: true,
        image: true,
        sortOrder: true,
        isActive: true,
        updatedAt: true,
      },
    });

    invalidateCatalogCache(authResult.storeId);
    return mobileOk({ category }, 201);
  } catch (error) {
    console.error("Mobile Categories POST Error:", error);
    return mobileError("حدث خطأ أثناء إنشاء القسم", 500);
  }
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "categories", "update");
  if ("response" in authResult) return authResult.response;

  try {
    const body = await request.json().catch(() => null);
    const id = String(body?.id || "");
    if (!id) return mobileError("معرف القسم مطلوب", 400);

    const data: Record<string, unknown> = {};
    if (body?.name !== undefined) data.name = String(body.name).trim();
    if (body?.description !== undefined) data.description = body.description || null;
    if (body?.image !== undefined) data.image = body.image || null;
    if (typeof body?.sortOrder === "number") data.sortOrder = body.sortOrder;
    if (body?.isActive !== undefined) data.isActive = !!body.isActive;

    const updated = await prisma.category.updateMany({
      where: { id, storeId: authResult.storeId },
      data,
    });
    if (updated.count === 0) return mobileError("القسم غير موجود", 404);

    invalidateCatalogCache(authResult.storeId);
    return mobileOk({ id, ...data, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Mobile Categories PATCH Error:", error);
    return mobileError("حدث خطأ أثناء تحديث القسم", 500);
  }
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "categories", "delete");
  if ("response" in authResult) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return mobileError("معرف القسم مطلوب", 400);

    const deleted = await prisma.category.deleteMany({
      where: { id, storeId: authResult.storeId },
    });
    if (deleted.count === 0) return mobileError("القسم غير موجود", 404);

    invalidateCatalogCache(authResult.storeId);
    return mobileOk({ id, deleted: true });
  } catch (error) {
    console.error("Mobile Categories DELETE Error:", error);
    return mobileError("حدث خطأ أثناء حذف القسم", 500);
  }
}
