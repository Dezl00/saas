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
  if (body?.entity === "governorate") {
    const name = String(body?.name || "").trim();
    if (!name) return mobileError("اسم المحافظة مطلوب", 400);
    const last = await prisma.deliveryGovernorate.findFirst({
      where: { storeId: authResult.storeId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    const governorate = await prisma.deliveryGovernorate.create({
      data: {
        storeId: authResult.storeId,
        name,
        whatsappNumber: body?.whatsappNumber ? String(body.whatsappNumber) : null,
        uniformFee: body?.uniformFee !== undefined && body.uniformFee !== null && body.uniformFee !== "" ? Number(body.uniformFee) : null,
        sortOrder: typeof body?.sortOrder === "number" ? body.sortOrder : (last?.sortOrder ?? -1) + 1,
        isActive: body?.isActive !== undefined ? !!body.isActive : true,
      },
      select: { id: true, name: true, whatsappNumber: true, uniformFee: true, isActive: true, sortOrder: true },
    });
    const store = await prisma.store.findUnique({ where: { id: authResult.storeId }, select: { subdomain: true } });
    invalidateStoreInfoCache(store?.subdomain);
    return mobileOk({ governorate: { ...governorate, uniformFee: governorate.uniformFee === null ? null : Number(governorate.uniformFee) } }, 201);
  }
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

  if (body?.entity === "governorate") {
    const data: Record<string, unknown> = {};
    if (body?.name !== undefined) data.name = String(body.name).trim();
    if (body?.whatsappNumber !== undefined) data.whatsappNumber = body.whatsappNumber || null;
    if (body?.uniformFee !== undefined) data.uniformFee = body.uniformFee === "" || body.uniformFee === null ? null : Number(body.uniformFee);
    if (body?.isActive !== undefined) data.isActive = !!body.isActive;
    if (typeof body?.sortOrder === "number") data.sortOrder = body.sortOrder;
    const updated = await prisma.deliveryGovernorate.updateMany({ where: { id, storeId: authResult.storeId }, data });
    if (updated.count === 0) return mobileError("المحافظة غير موجودة", 404);
    const store = await prisma.store.findUnique({ where: { id: authResult.storeId }, select: { subdomain: true } });
    invalidateStoreInfoCache(store?.subdomain);
    return mobileOk({ id, ...data });
  }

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

  if (searchParams.get("entity") === "governorate") {
    const where = { id, storeId: authResult.storeId };
    const governorate = await prisma.deliveryGovernorate.findFirst({ where, select: { id: true } });
    if (!governorate) return mobileError("المحافظة غير موجودة", 404);
    const linkedOrders = await prisma.deliveryArea.count({ where: { storeId: authResult.storeId, governorateId: id, orders: { some: {} } } });
    if (linkedOrders > 0) {
      await prisma.deliveryGovernorate.update({ where: { id }, data: { isActive: false } });
      await prisma.deliveryArea.updateMany({ where: { governorateId: id, storeId: authResult.storeId }, data: { isActive: false } });
      const store = await prisma.store.findUnique({ where: { id: authResult.storeId }, select: { subdomain: true } });
      invalidateStoreInfoCache(store?.subdomain);
      return mobileOk({ id, deleted: false, deactivated: true });
    }
    await prisma.deliveryGovernorate.deleteMany({ where });
    const store = await prisma.store.findUnique({ where: { id: authResult.storeId }, select: { subdomain: true } });
    invalidateStoreInfoCache(store?.subdomain);
    return mobileOk({ id, deleted: true });
  }

  const area = await prisma.deliveryArea.findFirst({
    where: { id, storeId: authResult.storeId },
    select: { id: true, _count: { select: { orders: true } } },
  });
  if (!area) return mobileError("المنطقة غير موجودة", 404);
  if (area._count.orders > 0) {
    await prisma.deliveryArea.update({ where: { id }, data: { isActive: false } });
  } else {
    await prisma.deliveryArea.delete({ where: { id } });
  }

  const store = await prisma.store.findUnique({
    where: { id: authResult.storeId },
    select: { subdomain: true },
  });
  invalidateStoreInfoCache(store?.subdomain);

  return mobileOk({ id, deleted: area._count.orders === 0, deactivated: area._count.orders > 0 });
}
