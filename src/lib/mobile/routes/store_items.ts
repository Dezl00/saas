import { prisma } from "@/lib/prisma";
import { checkProductLimit } from "@/lib/limits";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateCatalogCache } from "@/lib/mobile/cache";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "catalog", "view");
  if ("response" in authResult) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");

    const items = await prisma.menuItem.findMany({
      where: {
        storeId: authResult.storeId,
        ...(categoryId ? { categoryId } : {}),
      },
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
    });

    return mobileOk({
      items: items.map((item) => ({
        ...item,
        price: Number(item.price),
        sizes: item.sizes.map((s) => ({ ...s, price: Number(s.price) })),
        addons: item.addons.map((a) => ({ ...a, price: Number(a.price) })),
      })),
    });
  } catch (error) {
    console.error("Mobile Items GET Error:", error);
    return mobileError("حدث خطأ أثناء جلب الأصناف", 500);
  }
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "catalog", "create");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;

  try {
    const { allowed, limit } = await checkProductLimit(storeId);
    if (!allowed) {
      return mobileError(
        `لقد وصلت للحد الأقصى للأصناف (${limit} صنف) المسموح به في باقتك.`,
        403,
        "PLAN_LIMIT_REACHED"
      );
    }

    const body = await request.json().catch(() => null);
    const name = String(body?.name || "").trim();
    const categoryId = String(body?.categoryId || "");
    const price = Number(body?.price);

    if (!name || !categoryId || Number.isNaN(price) || price < 0) {
      return mobileError("الاسم والسعر والقسم بيانات مطلوبة", 400);
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, storeId },
      select: { id: true },
    });
    if (!category) return mobileError("القسم المحدد غير صحيح", 400);

    const sizes = Array.isArray(body?.sizes)
      ? body.sizes
          .filter((s: any) => s?.name && !Number.isNaN(Number(s?.price)))
          .map((s: any) => ({ name: String(s.name), price: Number(s.price) }))
      : [];
    const addons = Array.isArray(body?.addons)
      ? body.addons
          .filter((a: any) => a?.name && !Number.isNaN(Number(a?.price)))
          .map((a: any) => ({ name: String(a.name), price: Number(a.price) }))
      : [];

    const item = await prisma.menuItem.create({
      data: {
        storeId,
        categoryId,
        name,
        description: body?.description ? String(body.description) : null,
        price,
        image: body?.image ? String(body.image) : null,
        isAvailable: body?.isAvailable !== undefined ? !!body.isAvailable : true,
        isFeatured: !!body?.isFeatured,
        sortOrder: typeof body?.sortOrder === "number" ? body.sortOrder : 0,
        sizes: sizes.length ? { create: sizes } : undefined,
        addons: addons.length ? { create: addons } : undefined,
      },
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
    });

    invalidateCatalogCache(storeId);
    return mobileOk(
      {
        item: {
          ...item,
          price: Number(item.price),
          sizes: item.sizes.map((s) => ({ ...s, price: Number(s.price) })),
          addons: item.addons.map((a) => ({ ...a, price: Number(a.price) })),
        },
      },
      201
    );
  } catch (error) {
    console.error("Mobile Items POST Error:", error);
    return mobileError("حدث خطأ أثناء إضافة الصنف", 500);
  }
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "catalog", "update");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;

  try {
    const body = await request.json().catch(() => null);
    const id = String(body?.id || "");
    if (!id) return mobileError("معرف الصنف مطلوب", 400);

    const existing = await prisma.menuItem.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) return mobileError("الصنف غير موجود", 404);

    if (body?.categoryId !== undefined) {
      const cat = await prisma.category.findFirst({
        where: { id: String(body.categoryId), storeId },
        select: { id: true },
      });
      if (!cat) return mobileError("القسم غير صحيح", 400);
    }

    const data: Record<string, unknown> = {};
    if (body?.name !== undefined) data.name = String(body.name).trim();
    if (body?.description !== undefined) data.description = body.description || null;
    if (body?.price !== undefined) data.price = Number(body.price);
    if (body?.image !== undefined) data.image = body.image || null;
    if (body?.categoryId !== undefined) data.categoryId = String(body.categoryId);
    if (body?.isAvailable !== undefined) data.isAvailable = !!body.isAvailable;
    if (body?.isFeatured !== undefined) data.isFeatured = !!body.isFeatured;
    if (typeof body?.sortOrder === "number") data.sortOrder = body.sortOrder;

    if (Array.isArray(body?.sizes)) {
      data.sizes = {
        deleteMany: {},
        create: body.sizes
          .filter((s: any) => s?.name && !Number.isNaN(Number(s?.price)))
          .map((s: any) => ({ name: String(s.name), price: Number(s.price) })),
      };
    }

    if (Array.isArray(body?.addons)) {
      data.addons = {
        deleteMany: {},
        create: body.addons
          .filter((a: any) => a?.name && !Number.isNaN(Number(a?.price)))
          .map((a: any) => ({ name: String(a.name), price: Number(a.price) })),
      };
    }

    const item = await prisma.menuItem.update({
      where: { id },
      data,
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
    });

    invalidateCatalogCache(storeId);
    return mobileOk({
      item: {
        ...item,
        price: Number(item.price),
        sizes: item.sizes.map((s) => ({ ...s, price: Number(s.price) })),
        addons: item.addons.map((a) => ({ ...a, price: Number(a.price) })),
      },
    });
  } catch (error) {
    console.error("Mobile Items PATCH Error:", error);
    return mobileError("حدث خطأ أثناء تحديث الصنف", 500);
  }
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "catalog", "delete");
  if ("response" in authResult) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return mobileError("معرف الصنف مطلوب", 400);

    const deleted = await prisma.menuItem.deleteMany({
      where: { id, storeId: authResult.storeId },
    });
    if (deleted.count === 0) return mobileError("الصنف غير موجود", 404);

    invalidateCatalogCache(authResult.storeId);
    return mobileOk({ id, deleted: true });
  } catch (error: any) {
    if (error?.code === "P2003") {
      return mobileError("لا يمكن حذف الصنف لارتباطه بطلبات سابقة", 409);
    }
    console.error("Mobile Items DELETE Error:", error);
    return mobileError("حدث خطأ أثناء حذف الصنف", 500);
  }
}
