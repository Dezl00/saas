import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "coupons", "view");
  if ("response" in authResult) return authResult.response;

  const coupons = await prisma.coupon.findMany({
    where: { storeId: authResult.storeId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      type: true,
      value: true,
      minOrder: true,
      maxDiscount: true,
      usageLimit: true,
      usedCount: true,
      isActive: true,
      expiresAt: true,
      updatedAt: true,
    },
  });

  return mobileOk({
    coupons: coupons.map((c) => ({
      ...c,
      value: Number(c.value),
      minOrder: c.minOrder ? Number(c.minOrder) : null,
      maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
    })),
  });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "coupons", "create");
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const code = String(body?.code || "").trim().toUpperCase();
  const type = body?.type === "FIXED" ? "FIXED" : "PERCENTAGE";
  const value = Number(body?.value);

  if (!code || Number.isNaN(value) || value <= 0) {
    return mobileError("كود الكوبون والقيمة مطلوبان", 400);
  }

  try {
    const coupon = await prisma.coupon.create({
      data: {
        storeId: authResult.storeId,
        code,
        type,
        value,
        minOrder: body?.minOrder !== undefined && body.minOrder !== null ? Number(body.minOrder) : null,
        maxDiscount: body?.maxDiscount !== undefined && body.maxDiscount !== null ? Number(body.maxDiscount) : null,
        usageLimit: typeof body?.usageLimit === "number" ? body.usageLimit : null,
        isActive: body?.isActive !== undefined ? !!body.isActive : true,
        expiresAt: body?.expiresAt ? new Date(body.expiresAt) : null,
      },
      select: {
        id: true,
        code: true,
        type: true,
        value: true,
        isActive: true,
        usedCount: true,
        usageLimit: true,
        expiresAt: true,
        updatedAt: true,
      },
    });

    return mobileOk({ coupon: { ...coupon, value: Number(coupon.value) } }, 201);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return mobileError("كود الكوبون مستخدم مسبقاً", 409);
    }
    return mobileError("حدث خطأ أثناء إنشاء الكوبون", 500);
  }
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "coupons", "update");
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف الكوبون مطلوب", 400);

  const data: Record<string, unknown> = {};
  if (body?.code !== undefined) {
    const code = String(body.code).trim().toUpperCase();
    if (!code) return mobileError("كود الكوبون مطلوب", 400);
    data.code = code;
  }
  if (body?.type !== undefined) {
    if (body.type !== "FIXED" && body.type !== "PERCENTAGE") {
      return mobileError("نوع الخصم غير صالح", 400);
    }
    data.type = body.type;
  }
  if (body?.isActive !== undefined) data.isActive = !!body.isActive;
  if (body?.value !== undefined) {
    const value = Number(body.value);
    if (!Number.isFinite(value) || value <= 0) return mobileError("قيمة الخصم غير صالحة", 400);
    data.value = value;
  }
  if (body?.minOrder !== undefined) data.minOrder = body.minOrder === "" || body.minOrder === null ? null : Number(body.minOrder);
  if (body?.maxDiscount !== undefined) data.maxDiscount = body.maxDiscount === "" || body.maxDiscount === null ? null : Number(body.maxDiscount);
  if (body?.usageLimit !== undefined) data.usageLimit = body.usageLimit === "" || body.usageLimit === null ? null : Number(body.usageLimit);
  if (body?.expiresAt !== undefined) {
    const date = body.expiresAt ? new Date(String(body.expiresAt)) : null;
    if (date && Number.isNaN(date.getTime())) return mobileError("تاريخ الانتهاء غير صالح", 400);
    data.expiresAt = date;
  }

  try {
    const updated = await prisma.coupon.updateMany({
      where: { id, storeId: authResult.storeId },
      data,
    });
    if (updated.count === 0) return mobileError("الكوبون غير موجود", 404);
  } catch (error: any) {
    if (error?.code === "P2002") return mobileError("كود الكوبون مستخدم مسبقاً", 409);
    return mobileError("تعذر تحديث الكوبون", 500);
  }

  return mobileOk({ id, ...data });
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "coupons", "delete");
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return mobileError("معرف الكوبون مطلوب", 400);

  const deleted = await prisma.coupon.deleteMany({
    where: { id, storeId: authResult.storeId },
  });
  if (deleted.count === 0) return mobileError("الكوبون غير موجود", 404);

  return mobileOk({ id, deleted: true });
}
