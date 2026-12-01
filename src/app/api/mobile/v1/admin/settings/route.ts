import { prisma } from "@/lib/prisma";
import { mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";
import { invalidatePlatformSettingsCache } from "@/lib/mobile/cache";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const settings = await prisma.platformSetting.findUnique({
    where: { id: "1" },
    select: {
      id: true,
      name: true,
      logo: true,
      supportWhatsapp: true,
      enableEmailOtp: true,
      enablePhoneOtp: true,
      trialDays: true,
      graceDays: true,
      archiveDays: true,
      kashierEnabled: true,
      kashierMode: true,
      updatedAt: true,
    },
  });

  return mobileOk({ settings });
}

export async function PATCH(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const data: Record<string, unknown> = {};

  if (body?.name !== undefined) data.name = String(body.name).trim();
  if (body?.logo !== undefined) data.logo = body.logo || null;
  if (body?.supportWhatsapp !== undefined) data.supportWhatsapp = body.supportWhatsapp || null;
  if (body?.enableEmailOtp !== undefined) data.enableEmailOtp = !!body.enableEmailOtp;
  if (body?.enablePhoneOtp !== undefined) data.enablePhoneOtp = !!body.enablePhoneOtp;
  if (typeof body?.trialDays === "number") data.trialDays = body.trialDays;
  if (typeof body?.graceDays === "number") data.graceDays = body.graceDays;
  if (typeof body?.archiveDays === "number") data.archiveDays = body.archiveDays;

  const settings = await prisma.platformSetting.upsert({
    where: { id: "1" },
    update: data,
    create: { id: "1", ...data },
    select: {
      id: true,
      name: true,
      logo: true,
      supportWhatsapp: true,
      enableEmailOtp: true,
      enablePhoneOtp: true,
      trialDays: true,
      graceDays: true,
      archiveDays: true,
      updatedAt: true,
    },
  });

  invalidatePlatformSettingsCache();
  return mobileOk({ settings });
}
