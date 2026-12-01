import { prisma } from "@/lib/prisma";
import { issueMobileTokenPair, verifyMobileToken } from "@/lib/mobile/jwt";
import { mobileError, mobileOk } from "@/lib/mobile/auth";
import { getDefaultPermissions, type Permissions } from "@/lib/permissions";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const refreshToken = body?.refreshToken;

    if (!refreshToken || typeof refreshToken !== "string") {
      return mobileError("refreshToken مطلوب", 400);
    }

    const payload = verifyMobileToken(refreshToken, "refresh");
    if (!payload) {
      return mobileError("انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً", 401, "INVALID_REFRESH_TOKEN");
    }

    // 1 lightweight DB check to ensure account is still active and permissions are fresh
    if (payload.role === "STAFF") {
      const staff = await prisma.staffAccount.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          isActive: true,
          storeId: true,
          role: { select: { permissions: true } },
        },
      });

      if (!staff || !staff.isActive) {
        return mobileError("الحساب غير نشط", 401, "ACCOUNT_INACTIVE");
      }

      const perms = (staff.role?.permissions as unknown as Permissions) || getDefaultPermissions();
      const tokens = issueMobileTokenPair({
        sub: staff.id,
        role: "STAFF",
        storeId: staff.storeId,
        staffId: staff.id,
        staffPermissions: perms,
      });

      return mobileOk(tokens);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        status: true,
        isVerified: true,
        store: { select: { id: true } },
      },
    });

    if (!user || user.status === "SUSPENDED" || !user.isVerified) {
      return mobileError("الحساب موقوف أو غير مفعل", 401, "ACCOUNT_INACTIVE");
    }

    const role = user.role === "ADMIN" ? "ADMIN" : "OWNER";
    const tokens = issueMobileTokenPair({
      sub: user.id,
      role,
      storeId: user.store?.id || null,
      staffId: null,
      staffPermissions: null,
      impersonatingStoreId:
        role === "ADMIN" ? payload.impersonatingStoreId ?? null : null,
    });

    return mobileOk(tokens);
  } catch (error) {
    console.error("Mobile Refresh Error:", error);
    return mobileError("حدث خطأ أثناء تجديد الجلسة", 500);
  }
}
