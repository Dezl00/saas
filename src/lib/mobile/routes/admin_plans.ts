import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const plans = await prisma.plan.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      durationDays: true,
      isActive: true,
      sortOrder: true,
      features: true,
      _count: { select: { subscriptions: true } },
    },
  });

  return mobileOk({
    plans: plans.map((p) => ({ ...p, price: Number(p.price) })),
  });
}

export async function POST(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const price = Number(body?.price);
  const durationDays = Number(body?.durationDays ?? 30);

  if (!name || Number.isNaN(price) || price < 0) {
    return mobileError("اسم الباقة والسعر مطلوبان", 400);
  }

  const plan = await prisma.plan.create({
    data: {
      name,
      description: body?.description ? String(body.description) : null,
      price,
      durationDays: Number.isNaN(durationDays) ? 30 : durationDays,
      sortOrder: typeof body?.sortOrder === "number" ? body.sortOrder : 0,
      isActive: body?.isActive !== undefined ? !!body.isActive : true,
      features: body?.features || {},
    },
    select: { id: true, name: true, price: true, durationDays: true, isActive: true },
  });

  return mobileOk({ plan: { ...plan, price: Number(plan.price) } }, 201);
}

export async function PATCH(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف الباقة مطلوب", 400);

  const data: Record<string, unknown> = {};
  if (body?.name !== undefined) data.name = String(body.name).trim();
  if (body?.description !== undefined) data.description = body.description || null;
  if (body?.price !== undefined) data.price = Number(body.price);
  if (body?.durationDays !== undefined) data.durationDays = Number(body.durationDays);
  if (body?.isActive !== undefined) data.isActive = !!body.isActive;
  if (body?.features !== undefined) data.features = body.features;
  if (typeof body?.sortOrder === "number") data.sortOrder = body.sortOrder;

  const plan = await prisma.plan.update({
    where: { id },
    data,
    select: { id: true, name: true, price: true, isActive: true },
  });

  return mobileOk({ plan: { ...plan, price: Number(plan.price) } });
}
