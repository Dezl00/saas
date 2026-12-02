import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

async function ensureDefaultStore() {
  const systemUser = await prisma.user.upsert({ where: { email: "system@almenu.pro" }, update: {}, create: { email: "system@almenu.pro", name: "System Admin", password: "none", role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
  await prisma.store.upsert({ where: { id: "DEFAULT_STORE" }, update: {}, create: { id: "DEFAULT_STORE", name: "المنتجات الافتراضية (النظام)", subdomain: "default-system-template", userId: systemUser.id, type: "RESTAURANT", showDefaultProducts: false } });
}

export async function GET(request: Request) {
  const auth = requireMobileAdmin(request); if ("response" in auth) return auth.response;
  await ensureDefaultStore();
  const [categories, items, stores] = await Promise.all([
    prisma.category.findMany({ where: { storeId: "DEFAULT_STORE" }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { items: true } } } }),
    prisma.menuItem.findMany({ where: { storeId: "DEFAULT_STORE" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { category: { select: { id: true, name: true } }, sizes: true, addons: true } }),
    prisma.store.findMany({ where: { id: { not: "DEFAULT_STORE" } }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, subdomain: true, showDefaultProducts: true, categories: { select: { id: true } } } }),
  ]);
  return mobileOk({ categories, items: items.map((i) => ({ ...i, price: Number(i.price), sizes: i.sizes.map((s) => ({ ...s, price: Number(s.price) })), addons: i.addons.map((a) => ({ ...a, price: Number(a.price) })) })), stores });
}

export async function POST(request: Request) {
  const auth = requireMobileAdmin(request); if ("response" in auth) return auth.response;
  await ensureDefaultStore();
  const body = await request.json().catch(() => null);
  const entity = String(body?.entity || "item");
  const name = String(body?.name || "").trim();
  if (!name) return mobileError("الاسم مطلوب", 400);
  if (entity === "category") {
    const category = await prisma.category.create({ data: { storeId: "DEFAULT_STORE", name, description: body?.description ? String(body.description) : null, image: body?.image ? String(body.image) : null, sortOrder: Number(body?.sortOrder) || 0 } });
    return mobileOk({ category }, 201);
  }
  const categoryId = String(body?.categoryId || ""); const price = Number(body?.price);
  if (!categoryId || !Number.isFinite(price) || price < 0) return mobileError("اختر قسمًا وأدخل سعرًا صحيحًا", 400);
  const category = await prisma.category.findFirst({ where: { id: categoryId, storeId: "DEFAULT_STORE" }, select: { id: true } });
  if (!category) return mobileError("القسم المحدد غير موجود", 400);
  const parseOptions = (value: unknown) => Array.isArray(value) ? value.filter((x: any) => x?.name && Number.isFinite(Number(x?.price))).map((x: any) => ({ name: String(x.name), price: Number(x.price) })) : [];
  const item = await prisma.menuItem.create({ data: { storeId: "DEFAULT_STORE", categoryId, name, description: body?.description ? String(body.description) : null, image: body?.image ? String(body.image) : null, price, isAvailable: body?.isAvailable !== false, isFeatured: !!body?.isFeatured, sortOrder: Number(body?.sortOrder) || 0, sizes: { create: parseOptions(body?.sizes) }, addons: { create: parseOptions(body?.addons) } }, include: { category: { select: { id: true, name: true } }, sizes: true, addons: true } });
  return mobileOk({ item: { ...item, price: Number(item.price), sizes: item.sizes.map((s) => ({ ...s, price: Number(s.price) })), addons: item.addons.map((a) => ({ ...a, price: Number(a.price) })) } }, 201);
}

export async function PATCH(request: Request) {
  const auth = requireMobileAdmin(request); if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null); const entity = String(body?.entity || "item");
  if (entity === "store") {
    const storeId = String(body?.id || ""); if (!storeId) return mobileError("معرف المتجر مطلوب", 400);
    const store = await prisma.store.update({ where: { id: storeId }, data: { showDefaultProducts: !!body?.showDefaultProducts }, select: { id: true, showDefaultProducts: true } });
    return mobileOk({ store });
  }
  const id = String(body?.id || ""); if (!id) return mobileError("المعرف مطلوب", 400);
  if (entity === "category") {
    const data: Record<string, unknown> = {}; for (const key of ["name", "description", "image"] as const) if (body[key] !== undefined) data[key] = body[key] || null;
    for (const key of ["sortOrder", "isActive"] as const) if (body[key] !== undefined) data[key] = key === "isActive" ? !!body[key] : Number(body[key]);
    const result = await prisma.category.updateMany({ where: { id, storeId: "DEFAULT_STORE" }, data });
    if (!result.count) return mobileError("القسم غير موجود", 404);
    return mobileOk({ id, ...data });
  }
  const data: Record<string, unknown> = {};
  for (const key of ["name", "description", "image"] as const) if (body[key] !== undefined) data[key] = body[key] || null;
  for (const key of ["isAvailable", "isFeatured"] as const) if (body[key] !== undefined) data[key] = !!body[key];
  if (body.price !== undefined) data.price = Number(body.price);
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder);
  if (body.categoryId !== undefined) { const c = await prisma.category.findFirst({ where: { id: String(body.categoryId), storeId: "DEFAULT_STORE" }, select: { id: true } }); if (!c) return mobileError("القسم المحدد غير موجود", 400); data.categoryId = c.id; }
  const parseOptions = (value: unknown) => Array.isArray(value) ? value.filter((x: any) => x?.name && Number.isFinite(Number(x?.price))).map((x: any) => ({ name: String(x.name), price: Number(x.price) })) : [];
  if (body.sizes !== undefined) data.sizes = { deleteMany: {}, create: parseOptions(body.sizes) };
  if (body.addons !== undefined) data.addons = { deleteMany: {}, create: parseOptions(body.addons) };
  const existing = await prisma.menuItem.findFirst({ where: { id, storeId: "DEFAULT_STORE" }, select: { id: true } });
  if (!existing) return mobileError("الصنف غير موجود", 404);
  await prisma.menuItem.update({ where: { id }, data: data as any });
  return mobileOk({ id, updated: true });
}

export async function DELETE(request: Request) {
  const auth = requireMobileAdmin(request); if ("response" in auth) return auth.response;
  const url = new URL(request.url); const id = url.searchParams.get("id"); const entity = url.searchParams.get("entity") || "item";
  if (!id) return mobileError("المعرف مطلوب", 400);
  if (entity === "category") await prisma.category.deleteMany({ where: { id, storeId: "DEFAULT_STORE" } });
  else await prisma.menuItem.deleteMany({ where: { id, storeId: "DEFAULT_STORE" } });
  return mobileOk({ id, deleted: true });
}
