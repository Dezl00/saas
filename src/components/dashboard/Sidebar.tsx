"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  Settings,
  LogOut,
  Store,
  Home,
  Megaphone
} from "lucide-react";
import { cn } from "@/lib/utils";
import { hasPermission, type PermissionModule } from "@/lib/permissions";

interface SidebarProps {
  session?: any;
  subscription?: any;
}

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "الرئيسية", exact: true, module: "dashboard" as PermissionModule },
  { href: "/dashboard/catalog", icon: UtensilsCrossed, label: "المنتجات", module: "catalog" as PermissionModule },
  { href: "/dashboard/orders", icon: ShoppingBag, label: "العمليات", module: "orders" as PermissionModule },
  { href: "/dashboard/marketing/banners", icon: Megaphone, label: "التسويق", module: "banners" as PermissionModule },
  { href: "/dashboard/settings", icon: Settings, label: "الإعدادات", module: "settings" as PermissionModule },
];

export function Sidebar({ session, subscription }: SidebarProps) {
  const pathname = usePathname();

  const filteredItems = navItems.filter((item) => {
    if (!session || session.role !== "STAFF") return true;
    return hasPermission({ user: session }, item.module, "view");
  });

  return (
    <>
      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex md:flex-col fixed inset-y-0 right-0 w-64 bg-white border-l border-surface-200 z-30">
        <div className="p-6 border-b border-surface-100 flex-shrink-0">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[24px] bg-primary-100 flex items-center justify-center">
              <Store className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h2 className="font-bold text-surface-950">لوحة التحكم</h2>
              <p className="text-xs text-surface-800/50">إدارة المتجر</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {filteredItems.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-[24px] transition-all group",
                  isActive
                    ? "bg-primary-600 text-white font-bold"
                    : "text-surface-800/70 hover:bg-surface-50 hover:text-surface-950 font-medium"
                )}
              >
                <item.icon className={cn("w-5 h-5 transition-colors", isActive ? "text-white" : "group-hover:text-primary-500")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-surface-100 flex-shrink-0 flex flex-col gap-4">
          {subscription && (
            <div className="bg-primary-50 rounded-[20px] p-4 border border-primary-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-primary-900">{subscription.plan?.name || "الباقة الحالية"}</span>
                <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full", subscription.status === "TRIAL" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700")}>
                  {subscription.status === "TRIAL" ? "فترة تجريبية" : "مفعلة"}
                </span>
              </div>
              {subscription.status === "TRIAL" && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-primary-700 font-medium">الأيام المتبقية</span>
                    <span className="font-bold text-primary-900">
                      {Math.max(0, Math.ceil((new Date(subscription.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} يوم
                    </span>
                  </div>
                  <div className="w-full bg-primary-200/50 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-amber-500 h-full rounded-full transition-all" 
                      style={{ 
                        width: `${Math.min(100, Math.max(0, (Math.max(0, Math.ceil((new Date(subscription.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) / 7) * 100))}%` 
                      }}
                    />
                  </div>
                </div>
              )}
              {subscription.status !== "TRIAL" && subscription.endDate && (
                <div className="mt-2 text-xs text-primary-700 font-medium flex justify-between">
                  <span>تاريخ الانتهاء:</span>
                  <span>{new Date(subscription.endDate).toLocaleDateString("ar-EG")}</span>
                </div>
              )}
              <Link href="/dashboard/settings/billing" className="mt-3 block text-center text-xs font-bold text-primary-600 bg-white border border-primary-200 py-1.5 rounded-xl hover:bg-primary-50 transition-colors">
                ترقية الباقة
              </Link>
            </div>
          )}
          <Link
            href="/api/auth/signout"
            className="flex items-center gap-3 w-full px-4 py-3 rounded-[24px] text-error-500 hover:bg-red-50 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">تسجيل الخروج</span>
          </Link>
        </div>
      </aside>

      {/* Bottom Navigation (Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-surface-200 flex items-center justify-around p-2 pb-safe z-50">
        {filteredItems.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className={cn(
                "flex flex-col items-center gap-1 p-2 transition-colors",
                isActive ? "text-primary-600" : "text-surface-500 hover:text-primary-600 active:text-primary-600"
              )}
            >
              {item.href === "/dashboard" ? (
                <Home className="w-5 h-5" />
              ) : (
                <item.icon className="w-5 h-5" />
              )}
              <span className={cn("text-[10px]", isActive ? "font-bold" : "font-medium")}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
