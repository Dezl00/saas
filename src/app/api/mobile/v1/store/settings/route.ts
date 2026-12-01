import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";
import { invalidateStoreInfoCache } from "@/lib/mobile/cache";

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "admin",
  "api",
  "dashboard",
  "login",
  "register",
  "onboarding",
  "almenu",
  "app",
  "mail",
]);

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "settings", "view");
  if ("response" in authResult) return authResult.response;

  const store = await prisma.store.findUnique({
    where: { id: authResult.storeId },
    select: {
      id: true,
      name: true,
      description: true,
      logo: true,
      favicon: true,
      type: true,
      subdomain: true,
      phone: true,
      address: true,
      currency: true,
      primaryColor: true,
      whatsappNumber: true,
      enableWhatsappOrders: true,
      enablePushPopup: true,
      fontFamily: true,
      theme: true,
      showBanners: true,
      showHero: true,
      showDefaultProducts: true,
      hideProductDescription: true,
      hideProductAddButton: true,
      showFloatingIcons: true,
      governorateLabel: true,
      updatedAt: true,
    },
  });

  if (!store) return mobileError("المتجر غير موجود", 404);
  return mobileOk({ store });
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "settings", "update");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return mobileError("بيانات غير صالحة", 400);
  }

  const current = await prisma.store.findUnique({
    where: { id: storeId },
    select: { subdomain: true },
  });

  const data: Record<string, unknown> = {};
  const allowedStrings = [
    "name",
    "description",
    "logo",
    "favicon",
    "phone",
    "address",
    "currency",
    "primaryColor",
    "whatsappNumber",
    "fontFamily",
    "theme",
    "governorateLabel",
  ];
  for (const key of allowedStrings) {
    if (body[key] !== undefined) {
      data[key] = body[key] === "" ? null : String(body[key]);
    }
  }

  const allowedBooleans = [
    "enableWhatsappOrders",
    "enablePushPopup",
    "showBanners",
    "showHero",
    "showDefaultProducts",
    "hideProductDescription",
    "hideProductAddButton",
    "showFloatingIcons",
  ];
  for (const key of allowedBooleans) {
    if (body[key] !== undefined) {
      data[key] = !!body[key];
    }
  }

  if (body.subdomain !== undefined) {
    const sub = String(body.subdomain).trim().toLowerCase().replace(/\s+/g, "-");
    if (!/^[a-z0-9-]{3,30}$/.test(sub) || RESERVED_SUBDOMAINS.has(sub)) {
      return mobileError("اسم الرابط غير صالح أو محجوز", 400);
    }
    const existing = await prisma.store.findUnique({
      where: { subdomain: sub },
      select: { id: true },
    });
    if (existing && existing.id !== storeId) {
      return mobileError("هذا الرابط مستخدم من قبل متجر آخر", 409);
    }
    data.subdomain = sub;
  }

  const updated = await prisma.store.update({
    where: { id: storeId },
    data,
    select: { id: true, name: true, subdomain: true, updatedAt: true },
  });

  invalidateStoreInfoCache(current?.subdomain);
  invalidateStoreInfoCache(updated.subdomain);

  return mobileOk({ store: updated });
}
