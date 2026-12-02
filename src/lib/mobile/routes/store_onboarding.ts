import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAuth } from "@/lib/mobile/auth";
import { slugifyArabic } from "@/lib/slugify";

export async function POST(request: Request) {
  const auth = requireMobileAuth(request); if ("response" in auth) return auth.response;
  if (auth.user.role !== "OWNER" || !auth.user.storeId) return mobileError("إعداد المتجر متاح للمالك فقط", 403);
  const body = await request.json().catch(() => null);
  const step = Number(body?.step);
  const action = String(body?.action || "continue");
  const user = await prisma.user.findUnique({ where: { id: auth.user.id }, select: { onboardingStep: true } });
  if (!user) return mobileError("الحساب غير موجود", 404);
  if (user.onboardingStep >= 4) return mobileOk({ onboardingStep: 4, complete: true });
  if (step !== user.onboardingStep || ![1, 2, 3].includes(step)) return mobileError("خطوة الإعداد غير متزامنة. حدّث الصفحة وحاول مجددًا.", 409);
  const storeId = auth.user.storeId;

  if (step === 1) {
    let subdomain: string;
    if (action === "skip") {
      subdomain = `store-${Math.floor(100000 + Math.random() * 900000)}`;
      while (await prisma.store.findUnique({ where: { subdomain }, select: { id: true } })) subdomain = `store-${Math.floor(100000 + Math.random() * 900000)}`;
      await prisma.store.update({ where: { id: storeId }, data: { subdomain } });
    } else {
      const name = String(body?.name || "").trim();
      if (name.length < 2) return mobileError("اسم المتجر يجب أن يكون حرفين على الأقل", 400);
      let base = slugifyArabic(name) || "store"; base = base.slice(0, 25);
      subdomain = base; let suffix = 0;
      while (true) { const found = await prisma.store.findUnique({ where: { subdomain }, select: { id: true } }); if (!found || found.id === storeId) break; suffix++; subdomain = `${base.slice(0, 24 - String(suffix).length)}-${suffix}`; }
      await prisma.store.update({ where: { id: storeId }, data: { name, primaryColor: body?.primaryColor ? String(body.primaryColor) : "#f97316", logo: body?.logo ? String(body.logo) : null, subdomain } });
    }
    await prisma.user.update({ where: { id: auth.user.id }, data: { onboardingStep: 2 } });
    return mobileOk({ onboardingStep: 2, subdomain });
  }
  if (step === 2) {
    if (action !== "skip") await prisma.store.update({ where: { id: storeId }, data: { phone: body?.phone ? String(body.phone).trim() : null, whatsappNumber: body?.whatsappNumber ? String(body.whatsappNumber).trim() : null, address: body?.address ? String(body.address).trim() : null } });
    await prisma.user.update({ where: { id: auth.user.id }, data: { onboardingStep: 3 } });
    return mobileOk({ onboardingStep: 3 });
  }
  await prisma.user.update({ where: { id: auth.user.id }, data: { onboardingStep: 4 } });
  return mobileOk({ onboardingStep: 4, complete: true });
}
