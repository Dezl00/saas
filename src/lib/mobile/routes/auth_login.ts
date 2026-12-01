import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";
import { issueMobileTokenPair } from "@/lib/mobile/jwt";
import { mobileError, mobileOk } from "@/lib/mobile/auth";
import { getDefaultPermissions, type Permissions } from "@/lib/permissions";
import { loginSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const ip = await getClientIP();
    const ipLimit = await checkRateLimit({
      key: `mobile_login_ip:${ip}`,
      limit: 20,
      windowMs: 15 * 60 * 1000,
    });
    if (!ipLimit.success) {
      return mobileError("محاولات كثيرة جداً. يرجى الانتظار 15 دقيقة.", 429, "RATE_LIMITED");
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return mobileError("بيانات الطلب غير صالحة", 400);
    }

    // ===== Staff Login =====
    if (body.loginType === "staff") {
      const username = String(body.username || "").trim();
      const password = String(body.password || "");
      const storeSubdomain = String(body.storeSubdomain || "").trim().toLowerCase();

      if (!username || !password || !storeSubdomain) {
        return mobileError("يرجى إدخال اسم المستخدم وكلمة المرور ورابط المتجر", 400);
      }

      const staffLimit = await checkRateLimit({
        key: `mobile_login_staff:${storeSubdomain}:${username}`,
        limit: 10,
        windowMs: 5 * 60 * 1000,
      });
      if (!staffLimit.success) {
        return mobileError("محاولات كثيرة. يرجى الانتظار قليلاً.", 429, "RATE_LIMITED");
      }

      const stripped = storeSubdomain.replace(/^www\./, "");
      const withWww = `www.${stripped}`;

      const store = await prisma.store.findFirst({
        where: {
          OR: [
            { subdomain: stripped },
            { subdomain: withWww },
            { domains: { some: { name: stripped } } },
            { domains: { some: { name: withWww } } },
          ],
        },
        select: { id: true, status: true },
      });

      if (!store || store.status === "DELETED") {
        return mobileError("بيانات الدخول غير صحيحة", 401, "INVALID_CREDENTIALS");
      }

      const staffAccount = await prisma.staffAccount.findUnique({
        where: { storeId_username: { storeId: store.id, username } },
        select: {
          id: true,
          name: true,
          username: true,
          password: true,
          isActive: true,
          role: { select: { permissions: true } },
        },
      });

      if (!staffAccount || !staffAccount.isActive) {
        return mobileError("بيانات الدخول غير صحيحة أو الحساب موقوف", 401, "INVALID_CREDENTIALS");
      }

      const isValid = await bcrypt.compare(password, staffAccount.password);
      if (!isValid) {
        return mobileError("بيانات الدخول غير صحيحة", 401, "INVALID_CREDENTIALS");
      }

      // Update lastLoginAt without blocking response
      prisma.staffAccount
        .update({
          where: { id: staffAccount.id },
          data: { lastLoginAt: new Date() },
          select: { id: true },
        })
        .catch(() => {});

      const perms = (staffAccount.role?.permissions as unknown as Permissions) || getDefaultPermissions();

      const tokens = issueMobileTokenPair({
        sub: staffAccount.id,
        role: "STAFF",
        storeId: store.id,
        staffId: staffAccount.id,
        staffPermissions: perms,
      });

      return mobileOk({
        ...tokens,
        user: {
          id: staffAccount.id,
          name: staffAccount.name,
          email: `${staffAccount.username}@staff.internal`,
          role: "STAFF",
          storeId: store.id,
          staffId: staffAccount.id,
          permissions: perms,
        },
      });
    }

    // ===== Owner / Admin Login =====
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return mobileError(parsed.error.issues[0]?.message || "بيانات غير صالحة", 400);
    }

    const { email, password } = parsed.data;
    const emailLimit = await checkRateLimit({
      key: `mobile_login_email:${email}`,
      limit: 10,
      windowMs: 5 * 60 * 1000,
    });
    if (!emailLimit.success) {
      return mobileError("محاولات كثيرة. يرجى الانتظار قليلاً.", 429, "RATE_LIMITED");
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        status: true,
        isVerified: true,
        onboardingStep: true,
        store: { select: { id: true } },
      },
    });

    if (!user || !user.password) {
      return mobileError("البريد الإلكتروني أو كلمة المرور غير صحيحة", 401, "INVALID_CREDENTIALS");
    }

    if (user.status === "SUSPENDED") {
      return mobileError("تم إيقاف حسابك، يرجى التواصل مع الدعم", 403, "ACCOUNT_SUSPENDED");
    }

    if (!user.isVerified) {
      return mobileError("يرجى تفعيل حسابك أولاً", 403, "UNVERIFIED");
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return mobileError("البريد الإلكتروني أو كلمة المرور غير صحيحة", 401, "INVALID_CREDENTIALS");
    }

    const role = user.role === "ADMIN" ? "ADMIN" : "OWNER";
    const storeId = user.store?.id || null;

    const tokens = issueMobileTokenPair({
      sub: user.id,
      role,
      storeId,
      staffId: null,
      staffPermissions: null,
    });

    return mobileOk({
      ...tokens,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role,
        storeId,
        onboardingStep: user.onboardingStep,
      },
    });
  } catch (error) {
    console.error("Mobile Login Error:", error);
    return mobileError("حدث خطأ داخلي أثناء تسجيل الدخول", 500);
  }
}
