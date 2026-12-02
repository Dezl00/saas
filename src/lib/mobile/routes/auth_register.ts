import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations";
import { createUserWithStore } from "@/app/(auth)/actions";
import { issueMobileTokenPair } from "@/lib/mobile/jwt";
import { mobileError, mobileOk } from "@/lib/mobile/auth";

export async function POST(request: Request) {
  try {
    const ip = await getClientIP();
    const ipLimit = await checkRateLimit({
      key: `mobile_register_ip:${ip}`,
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    if (!ipLimit.success) {
      return mobileError("تم تجاوز الحد المسموح للتسجيل، يرجى المحاولة لاحقاً", 429, "RATE_LIMITED");
    }

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return mobileError(parsed.error.issues[0]?.message || "بيانات غير صالحة", 400);
    }

    const { name, email, password } = parsed.data;
    const phone = body?.phone ? String(body.phone).trim() : null;

    const policy = await prisma.platformSetting.findUnique({
      where: { id: "1" },
      select: { enableEmailOtp: true, enablePhoneOtp: true },
    });
    if (policy?.enableEmailOtp || ((policy?.enablePhoneOtp ?? true) && phone)) {
      return mobileError("أكمل التسجيل والتحقق على موقع المنصة ثم سجّل الدخول هنا", 409, "WEB_VERIFICATION_REQUIRED");
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return mobileError("البريد الإلكتروني مستخدم بالفعل", 409, "EMAIL_EXISTS");
    }

    const user = await createUserWithStore({ name, email, password, phone }, true, null);
    const store = await prisma.store.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    const tokens = issueMobileTokenPair({
      sub: user.id,
      role: "OWNER",
      storeId: store?.id || null,
      staffId: null,
      staffPermissions: null,
    });

    return mobileOk(
      {
        ...tokens,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: "OWNER",
          storeId: store?.id || null,
          onboardingStep: user.onboardingStep,
        },
      },
      201
    );
  } catch (error) {
    console.error("Mobile Register Error:", error);
    return mobileError("حدث خطأ أثناء إنشاء الحساب", 500);
  }
}
