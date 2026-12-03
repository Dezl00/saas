import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk } from "@/lib/mobile/auth";
import { issueMobileTokenPair } from "@/lib/mobile/jwt";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const otpCode = String(body?.otpCode || "").trim();
  if (!email || !/^\d{6}$/.test(otpCode)) return mobileError("أدخل البريد وكود التحقق المكون من 6 أرقام", 400);
  const ip = await getClientIP();
  const limit = await checkRateLimit({ key: `mobile_register_verify:${email}_${ip}`, limit: 5, windowMs: 15 * 60 * 1000 });
  if (!limit.success) return mobileError("محاولات كثيرة. يرجى الانتظار قبل المحاولة مرة أخرى.", 429, "RATE_LIMITED");
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true, role: true, phone: true, isVerified: true, otpCode: true, otpExpiry: true, onboardingStep: true } });
  if (!user || user.isVerified || user.role !== "OWNER" || user.otpCode !== otpCode) return mobileError("كود التحقق غير صحيح", 400, "INVALID_OTP");
  if (user.otpExpiry && user.otpExpiry < new Date()) return mobileError("انتهت صلاحية كود التحقق، أعد التسجيل", 400, "OTP_EXPIRED");

  const [settings, plan] = await Promise.all([
    prisma.platformSetting.findUnique({ where: { id: "1" }, select: { trialDays: true } }),
    prisma.plan.findFirst({ where: { name: "الباقة الاحترافية" } }).then(async (found) => found ?? prisma.plan.findFirst({ orderBy: { price: "desc" } })),
  ]);
  const selectedPlan = plan ?? await prisma.plan.create({ data: { name: "الباقة الاحترافية", price: 99, durationDays: 30, features: {} } });
  const trialDays = settings?.trialDays || 7;
  const store = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { isVerified: true, otpCode: null, otpExpiry: null } });
    const created = await tx.store.create({ data: { name: "متجر جديد", type: "RESTAURANT", userId: user.id } });
    const endDate = new Date(); endDate.setDate(endDate.getDate() + trialDays);
    await tx.subscription.create({ data: { storeId: created.id, planId: selectedPlan.id, status: "TRIAL", startDate: new Date(), endDate } });
    return created;
  });
  try { await prisma.adminNotification.create({ data: { title: "مستخدم جديد", message: `سجل ${user.name} حساباً جديداً وتم تفعيل البريد.`, type: "NEW_USER", link: "/admin/users" } }); } catch { /* Admin notifications must not block registration. */ }
  const tokens = issueMobileTokenPair({ sub: user.id, role: "OWNER", storeId: store.id, staffId: null, staffPermissions: null });
  return mobileOk({ ...tokens, user: { id: user.id, name: user.name, email: user.email, role: "OWNER", storeId: store.id, onboardingStep: user.onboardingStep } });
}
