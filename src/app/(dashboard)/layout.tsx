import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { cookies } from "next/headers";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Toaster } from "react-hot-toast";
import { PageTransitionLoader } from "@/components/ui/PageTransitionLoader";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { connection } from "next/server";
import { SubscriptionGuard } from "@/components/dashboard/SubscriptionGuard";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const session = await auth();

  if (!session || (session.user.role !== "OWNER" && session.user.role !== "ADMIN" && session.user.role !== "STAFF")) {
    redirect("/login");
  }

  const cookieStore = await cookies();
  const isAdminImpersonating = session?.user?.role === "ADMIN" && cookieStore.has("admin_managed_store_id");

  if (session.user.role === "ADMIN" && !isAdminImpersonating) {
    redirect("/admin");
  }

  const [userData, platformSettings, storeData] = await Promise.all([
    session.user.role === "OWNER" && !isAdminImpersonating 
      ? import("@/lib/prisma").then(m => m.prisma.user.findUnique({ where: { id: session.user.id }, select: { onboardingStep: true } }))
      : Promise.resolve(null),
    import("@/lib/prisma").then(m => m.prisma.platformSetting.findFirst().catch(e => {
      console.error("Error fetching platform settings:", e);
      return null;
    })),
    session.user.storeId
      ? import("@/lib/prisma").then(m => m.prisma.store.findUnique({
          where: { id: session.user.storeId as string },
          include: { subscription: { include: { plan: true } } }
        }))
      : Promise.resolve(null)
  ]);

  if (userData && userData.onboardingStep < 4) {
    redirect("/onboarding");
  }

  let platformSetting: any = platformSettings || { dashboardTheme: "blue", dashboardFont: "cairo", dashboardCustomColor: null };

  const customColorStyles = platformSetting.dashboardTheme === "custom" && platformSetting.dashboardCustomColor ? {
    "--color-primary-50": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 10%, white)`,
    "--color-primary-100": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 20%, white)`,
    "--color-primary-200": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 40%, white)`,
    "--color-primary-300": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 60%, white)`,
    "--color-primary-400": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 80%, white)`,
    "--color-primary-500": platformSetting.dashboardCustomColor,
    "--color-primary-600": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 80%, black)`,
    "--color-primary-700": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 60%, black)`,
    "--color-primary-800": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 40%, black)`,
    "--color-primary-900": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 20%, black)`,
    "--color-primary-950": `color-mix(in srgb, ${platformSetting.dashboardCustomColor} 10%, black)`,
  } as React.CSSProperties : {};

  return (
    <div 
      className={`min-h-screen bg-white flex flex-col md:flex-row w-full overflow-x-clip theme-${platformSetting.dashboardTheme} font-${platformSetting.dashboardFont} dashboard-layout`}
      dir="rtl"
      style={customColorStyles}
    >
      <SubscriptionGuard subscription={storeData?.subscription} />
      <Sidebar 
        session={session?.user ? { role: session.user.role, staffPermissions: (session.user as any).staffPermissions } : undefined} 
        subscription={storeData?.subscription}
      />
      
      {/* Main Content Area */}
      <div className="flex-1 md:mr-64 flex flex-col min-h-screen relative w-full max-w-full">
        <DashboardHeader 
          userName={session?.user?.name || "المستخدم"} 
          isAdminImpersonating={isAdminImpersonating} 
        />

        {/* Page Content */}
        <main className="flex-1 pt-16 pb-20 md:pb-8 w-full max-w-full overflow-x-clip">
          <div className="p-4 md:p-8 max-w-6xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>

      <Toaster position="top-center" />
    </div>
  );
}
