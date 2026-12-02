import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mobileOk, requireMobileAuth } from "@/lib/mobile/auth";
import { resolveMobileTheme } from "@/lib/mobile/theme";
import { getFullPermissions, isStoreOwner } from "@/lib/permissions";
import { DEFAULT_TRIAL_LIMITS } from "@/lib/limits";

export async function GET(request: Request) {
  const authResult = requireMobileAuth(request);
  if ("response" in authResult) return authResult.response;

  const { user } = authResult;

  try {
    const [platformSetting, store, userRecord] = await Promise.all([
      prisma.platformSetting.findUnique({
        where: { id: "1" },
        select: {
          name: true,
          logo: true,
          supportWhatsapp: true,
          dashboardTheme: true,
          dashboardFont: true,
          dashboardCustomColor: true,
          updatedAt: true,
        },
      }),
      user.storeId
        ? prisma.store.findUnique({
            where: { id: user.storeId },
            select: {
              id: true,
              name: true,
              subdomain: true,
              status: true,
              type: true,
              currency: true,
              logo: true,
              phone: true,
              address: true,
              whatsappNumber: true,
              primaryColor: true,
              fontFamily: true,
              theme: true,
              updatedAt: true,
              subscription: {
                select: {
                  status: true,
                  startDate: true,
                  endDate: true,
                  plan: {
                    select: {
                      id: true,
                      name: true,
                      features: true,
                    },
                  },
                },
              },
            },
          })
        : Promise.resolve(null),
      prisma.user.findUnique({ where: { id: user.id }, select: { onboardingStep: true } }),
    ]);

    // ETag check to avoid redundant payload transfer
    const etagSource = `${user.id}:${user.role}:${user.storeId || "none"}:${
      platformSetting?.updatedAt?.toISOString() || "0"
    }:${store?.updatedAt?.toISOString() || "0"}:${userRecord?.onboardingStep ?? 4}`;
    const etag = `"${Buffer.from(etagSource).toString("base64url")}"`;

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, { status: 304, headers: { ETag: etag } });
    }

    const theme = resolveMobileTheme(platformSetting);
    const permissions = isStoreOwner({ user })
      ? getFullPermissions()
      : user.staffPermissions;

    let limits = DEFAULT_TRIAL_LIMITS;
    if (store?.subscription?.plan?.features) {
      const f = store.subscription.plan.features as Record<string, unknown>;
      limits = {
        products: typeof f.products === "number" ? f.products : DEFAULT_TRIAL_LIMITS.products,
        branches: typeof f.branches === "number" ? f.branches : DEFAULT_TRIAL_LIMITS.branches,
        staff: typeof f.staff === "number" ? f.staff : DEFAULT_TRIAL_LIMITS.staff,
        reports: !!f.reports,
        qr: f.qr !== undefined ? !!f.qr : DEFAULT_TRIAL_LIMITS.qr,
        inventory: !!f.inventory,
        customDomain: !!f.customDomain,
        ai: !!f.ai,
      };
    }

    return mobileOk(
      {
        serverTime: new Date().toISOString(),
        user: {
          id: user.id,
          role: user.role,
          storeId: user.storeId,
          staffId: user.staffId,
          impersonatingStoreId: user.impersonatingStoreId,
          onboardingStep: userRecord?.onboardingStep ?? 4,
          permissions,
        },
        platform: {
          name: platformSetting?.name || "منصتك",
          logo: platformSetting?.logo || null,
          supportWhatsapp: platformSetting?.supportWhatsapp || null,
        },
        theme,
        store: store
          ? {
              id: store.id,
              name: store.name,
              subdomain: store.subdomain,
              status: store.status,
              type: store.type,
              currency: store.currency,
              logo: store.logo,
              phone: store.phone,
              address: store.address,
              whatsappNumber: store.whatsappNumber,
              primaryColor: store.primaryColor,
              fontFamily: store.fontFamily,
              theme: store.theme,
              subscription: store.subscription
                ? {
                    status: store.subscription.status,
                    startDate: store.subscription.startDate,
                    endDate: store.subscription.endDate,
                    planName: store.subscription.plan?.name || null,
                    limits,
                  }
                : null,
            }
          : null,
      },
      200,
      {
        ETag: etag,
        "Cache-Control": "private, max-age=0, must-revalidate",
      }
    );
  } catch (error) {
    console.error("Mobile Bootstrap Error:", error);
    return NextResponse.json(
      { ok: false, error: "حدث خطأ أثناء تحميل البيانات الأساسية" },
      { status: 500 }
    );
  }
}
