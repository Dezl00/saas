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
      facebookUrl: true,
      instagramUrl: true,
      twitterUrl: true,
      tiktokUrl: true,
      snapchatUrl: true,
      showFacebook: true,
      showInstagram: true,
      showTwitter: true,
      showTiktok: true,
      showSnapchat: true,
      enableWhatsappOrders: true,
      enablePushPopup: true,
      fontFamily: true,
      theme: true,
      enableLandingPage: true,
      landingHeroTitle: true,
      landingHeroDescription: true,
      landingHeroImage: true,
      landingHeroOverlayOpacity: true,
      mapLatitude: true,
      mapLongitude: true,
      workingHours: true,
      showWatermark: true,
      enableCustomCopyright: true,
      customCopyrightName: true,
      customCopyrightUrl: true,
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
  for (const key of ["name", "currency", "fontFamily", "theme"] as const) {
    if (body[key] !== undefined && !String(body[key] ?? "").trim()) {
      return mobileError(`حقل ${key} لا يمكن أن يكون فارغًا`, 400);
    }
  }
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
    "facebookUrl",
    "instagramUrl",
    "twitterUrl",
    "tiktokUrl",
    "snapchatUrl",
    "fontFamily",
    "theme",
    "governorateLabel",
    "landingHeroTitle",
    "landingHeroDescription",
    "landingHeroImage",
    "mapLatitude",
    "mapLongitude",
    "customCopyrightName",
    "customCopyrightUrl",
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
    "showFacebook",
    "showInstagram",
    "showTwitter",
    "showTiktok",
    "showSnapchat",
    "enableLandingPage",
    "showWatermark",
    "enableCustomCopyright",
  ];
  for (const key of allowedBooleans) {
    if (body[key] !== undefined) {
      data[key] = !!body[key];
    }
  }

  if (body.workingHours !== undefined) {
    if (body.workingHours === null || typeof body.workingHours === "object") data.workingHours = body.workingHours;
    else return mobileError("مواعيد العمل غير صالحة", 400);
  }
  if (body.landingHeroOverlayOpacity !== undefined) {
    const opacity = Number(body.landingHeroOverlayOpacity);
    if (!Number.isInteger(opacity) || opacity < 0 || opacity > 100) return mobileError("شفافية صورة الواجهة يجب أن تكون بين 0 و100", 400);
    data.landingHeroOverlayOpacity = opacity;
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
