import { prisma } from "@/lib/prisma";
import { checkBranchLimit } from "@/lib/limits";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateStoreInfoCache } from "@/lib/mobile/cache";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "branches", "view");
  if ("response" in authResult) return authResult.response;

  const branches = await prisma.branch.findMany({
    where: { storeId: authResult.storeId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      address: true,
      phone: true,
      whatsappNumber: true,
      mapUrl: true,
      workingHours: true,
      isActive: true,
      updatedAt: true,
    },
  });

  return mobileOk({ branches });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "branches", "create");
  if ("response" in authResult) return authResult.response;

  const { allowed, limit } = await checkBranchLimit(authResult.storeId);
  if (!allowed) {
    return mobileError(
      `لقد وصلت للحد الأقصى للفروع (${limit} فرع) المسموح به في باقتك.`,
      403,
      "PLAN_LIMIT_REACHED"
    );
  }

  const body = await request.json().catch(() => null);
  const name = String(body?.name || "").trim();
  if (!name) return mobileError("اسم الفرع مطلوب", 400);

  const [branch, store] = await Promise.all([
    prisma.branch.create({
      data: {
        storeId: authResult.storeId,
        name,
        address: body?.address ? String(body.address) : null,
        phone: body?.phone ? String(body.phone) : null,
        whatsappNumber: body?.whatsappNumber ? String(body.whatsappNumber) : null,
        mapUrl: body?.mapUrl ? String(body.mapUrl) : null,
        workingHours: body?.workingHours ? String(body.workingHours) : null,
        isActive: body?.isActive !== undefined ? !!body.isActive : true,
      },
      select: {
        id: true,
        name: true,
        address: true,
        phone: true,
        whatsappNumber: true,
        isActive: true,
        workingHours: true,
        mapUrl: true,
        updatedAt: true,
      },
    }),
    prisma.store.findUnique({
      where: { id: authResult.storeId },
      select: { subdomain: true },
    }),
  ]);

  invalidateStoreInfoCache(store?.subdomain);
  return mobileOk({ branch }, 201);
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "branches", "update");
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف الفرع مطلوب", 400);

  const data: Record<string, unknown> = {};
  if (body?.name !== undefined) data.name = String(body.name).trim();
  if (body?.address !== undefined) data.address = body.address || null;
  if (body?.phone !== undefined) data.phone = body.phone || null;
  if (body?.whatsappNumber !== undefined) data.whatsappNumber = body.whatsappNumber || null;
  if (body?.mapUrl !== undefined) data.mapUrl = body.mapUrl || null;
  if (body?.workingHours !== undefined) data.workingHours = body.workingHours || null;
  if (body?.isActive !== undefined) data.isActive = !!body.isActive;

  const updated = await prisma.branch.updateMany({
    where: { id, storeId: authResult.storeId },
    data,
  });
  if (updated.count === 0) return mobileError("الفرع غير موجود", 404);

  const store = await prisma.store.findUnique({
    where: { id: authResult.storeId },
    select: { subdomain: true },
  });
  invalidateStoreInfoCache(store?.subdomain);

  return mobileOk({ id, ...data });
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "branches", "delete");
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return mobileError("معرف الفرع مطلوب", 400);

  const deleted = await prisma.branch.deleteMany({
    where: { id, storeId: authResult.storeId },
  });
  if (deleted.count === 0) return mobileError("الفرع غير موجود", 404);

  const store = await prisma.store.findUnique({
    where: { id: authResult.storeId },
    select: { subdomain: true },
  });
  invalidateStoreInfoCache(store?.subdomain);

  return mobileOk({ id, deleted: true });
}
