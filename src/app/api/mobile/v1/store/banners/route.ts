import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateBannersCache } from "@/lib/mobile/cache";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "banners", "view");
  if ("response" in authResult) return authResult.response;

  const banners = await prisma.storeBanner.findMany({
    where: { storeId: authResult.storeId },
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
  });

  return mobileOk({ banners });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "banners", "create");
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const image = String(body?.image || "").trim();
  if (!image) return mobileError("صورة البانر مطلوبة", 400);

  const banner = await prisma.storeBanner.create({
    data: {
      storeId: authResult.storeId,
      image,
      title: body?.title ? String(body.title) : null,
      link: body?.link ? String(body.link) : null,
      sortOrder: typeof body?.sortOrder === "number" ? body.sortOrder : 0,
      isActive: body?.isActive !== undefined ? !!body.isActive : true,
    },
    select: {
      id: true,
      image: true,
      title: true,
      link: true,
      sortOrder: true,
      isActive: true,
      updatedAt: true,
    },
  });

  invalidateBannersCache(authResult.storeId);
  return mobileOk({ banner }, 201);
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "banners", "update");
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف البانر مطلوب", 400);

  const data: Record<string, unknown> = {};
  if (body?.image !== undefined) data.image = String(body.image);
  if (body?.title !== undefined) data.title = body.title || null;
  if (body?.link !== undefined) data.link = body.link || null;
  if (typeof body?.sortOrder === "number") data.sortOrder = body.sortOrder;
  if (body?.isActive !== undefined) data.isActive = !!body.isActive;

  const updated = await prisma.storeBanner.updateMany({
    where: { id, storeId: authResult.storeId },
    data,
  });
  if (updated.count === 0) return mobileError("البانر غير موجود", 404);

  invalidateBannersCache(authResult.storeId);
  return mobileOk({ id, ...data });
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "banners", "delete");
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return mobileError("معرف البانر مطلوب", 400);

  const deleted = await prisma.storeBanner.deleteMany({
    where: { id, storeId: authResult.storeId },
  });
  if (deleted.count === 0) return mobileError("البانر غير موجود", 404);

  invalidateBannersCache(authResult.storeId);
  return mobileOk({ id, deleted: true });
}
