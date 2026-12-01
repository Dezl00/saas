import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateStoreInfoCache } from "@/lib/mobile/cache";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "deliveryAreas", "view");
  if ("response" in authResult) return authResult.response;

  const [governorates, areas] = await Promise.all([
    prisma.deliveryGovernorate.findMany({
      where: { storeId: authResult.storeId },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        whatsappNumber: true,
        uniformFee: true,
        isActive: true,
        sortOrder: true,
      },
    }),
    prisma.deliveryArea.findMany({
      where: { storeId: authResult.storeId },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        deliveryFee: true,
        isActive: true,
        governorateId: true,
      },
    }),
  ]);

  return mobileOk({
    governorates: governorates.map((g) => ({
      ...g,
      uniformFee: g.uniformFee !== null ? Number(g.uniformFee) : null,
    })),
    areas: areas.map((a) => ({
      ...a,
      deliveryFee: Number(a.deliveryFee),
    })),
  });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "deliveryAreas", "create");
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const deliveryFee = Number(body?.deliveryFee ?? 0);
  if (!name || Number.isNaN(deliveryFee) || deliveryFee < 0) {
    return mobileError("اسم المنطقة ورسوم التوصيل مطلوبان", 400);
  }

  const area = await prisma.deliveryArea.create({
    data: {
      storeId: authResult.storeId,
      name,
      deliveryFee,
      governorateId: body?.governorateId ? String(body.governorateId) : null,
      isActive: body?.isActive !== undefined ? !!body.isActive : true,
    },
    select: {
      id: true,
      name: true,
      deliveryFee: true,
      isActive: true,
      governorateId: true,
    },
  });

  const store = await prisma.store.findUnique({
    where: { id: authResult.storeId },
    select: { subdomain: true },
  });
  invalidateStoreInfoCache(store?.subdomain);

  return mobileOk({ area: { ...area, deliveryFee: Number(area.deliveryFee) } }, 201);
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "deliveryAreas", "update");
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف المنطقة مطلوب", 400);

  const data: Record<string, unknown> = {};
  if (body?.name !== undefined) data.name = String(body.name).trim();
  if (body?.deliveryFee !== undefined) data.deliveryFee = Number(body.deliveryFee);
  if (body?.isActive !== undefined) data.isActive = !!body.isActive;

  const updated = await prisma.deliveryArea.updateMany({
    where: { id, storeId: authResult.storeId },
    data,
  });
  if (updated.count === 0) return mobileError("المنطقة غير موجودة", 404);

  const store = await prisma.store.findUnique({
    where: { id: authResult.storeId },
    select: { subdomain: true },
  });
  invalidateStoreInfoCache(store?.subdomain);

  return mobileOk({ id, ...data });
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "deliveryAreas", "delete");
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return mobileError("معرف المنطقة مطلوب", 400);

  const deleted = await prisma.deliveryArea.deleteMany({
    where: { id, storeId: authResult.storeId },
  });
  if (deleted.count === 0) return mobileError("المنطقة غير موجودة", 404);

  const store = await prisma.store.findUnique({
    where: { id: authResult.storeId },
    select: { subdomain: true },
  });
  invalidateStoreInfoCache(store?.subdomain);

  return mobileOk({ id, deleted: true });
}
