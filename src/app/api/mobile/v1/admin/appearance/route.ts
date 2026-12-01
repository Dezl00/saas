import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";
import { invalidatePlatformSettingsCache } from "@/lib/mobile/cache";
import { resolveMobileTheme } from "@/lib/mobile/theme";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const setting = await prisma.platformSetting.findUnique({
    where: { id: "1" },
    select: {
      dashboardTheme: true,
      dashboardFont: true,
      dashboardCustomColor: true,
      updatedAt: true,
    },
  });

  return mobileOk({
    setting,
    theme: resolveMobileTheme(setting),
  });
}

export async function PATCH(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const dashboardTheme = String(body?.dashboardTheme || "blue");
  const dashboardFont = String(body?.dashboardFont || "cairo");
  const dashboardCustomColor = body?.dashboardCustomColor
    ? String(body.dashboardCustomColor)
    : null;

  if (!dashboardTheme || !dashboardFont) {
    return mobileError("الثيم والخط مطلوبان", 400);
  }

  const updated = await prisma.platformSetting.upsert({
    where: { id: "1" },
    update: { dashboardTheme, dashboardFont, dashboardCustomColor },
    create: { id: "1", dashboardTheme, dashboardFont, dashboardCustomColor },
    select: {
      dashboardTheme: true,
      dashboardFont: true,
      dashboardCustomColor: true,
      updatedAt: true,
    },
  });

  invalidatePlatformSettingsCache();
  return mobileOk({
    setting: updated,
    theme: resolveMobileTheme(updated),
  });
}
