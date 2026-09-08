// ===== Permission Modules & Actions =====

export type PermissionAction = "view" | "create" | "update" | "delete";

export type PermissionModule =
  | "dashboard"
  | "catalog"
  | "categories"
  | "orders"
  | "banners"
  | "coupons"
  | "pushNotifications"
  | "branches"
  | "deliveryAreas"
  | "settings"
  | "appearance"
  | "billing"
  | "staff";

export interface ModulePermissions {
  view: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
}

export type Permissions = Record<PermissionModule, ModulePermissions>;

// ===== Module Metadata (for UI) =====

export const PERMISSION_MODULES: {
  key: PermissionModule;
  label: string;
  description: string;
  actions: { key: PermissionAction; label: string }[];
}[] = [
  {
    key: "dashboard",
    label: "الرئيسية",
    description: "عرض لوحة التحكم والإحصائيات",
    actions: [{ key: "view", label: "عرض" }],
  },
  {
    key: "catalog",
    label: "المنتجات",
    description: "إدارة المنتجات والأصناف",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إضافة" },
      { key: "update", label: "تعديل" },
      { key: "delete", label: "حذف" },
    ],
  },
  {
    key: "categories",
    label: "الأقسام",
    description: "إدارة أقسام المنتجات",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إضافة" },
      { key: "update", label: "تعديل" },
      { key: "delete", label: "حذف" },
    ],
  },
  {
    key: "orders",
    label: "الطلبات",
    description: "عرض وإدارة الطلبات",
    actions: [
      { key: "view", label: "عرض" },
      { key: "update", label: "تعديل الحالة" },
    ],
  },
  {
    key: "banners",
    label: "البانرات",
    description: "إدارة العروض والبانرات",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إضافة" },
      { key: "update", label: "تعديل" },
      { key: "delete", label: "حذف" },
    ],
  },
  {
    key: "coupons",
    label: "كوبونات الخصم",
    description: "إدارة كوبونات الخصم",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إضافة" },
      { key: "update", label: "تعديل" },
      { key: "delete", label: "حذف" },
    ],
  },
  {
    key: "pushNotifications",
    label: "الإشعارات",
    description: "إرسال إشعارات Push",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إرسال" },
    ],
  },
  {
    key: "branches",
    label: "الفروع",
    description: "إدارة فروع المتجر",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إضافة" },
      { key: "update", label: "تعديل" },
      { key: "delete", label: "حذف" },
    ],
  },
  {
    key: "deliveryAreas",
    label: "مناطق التوصيل",
    description: "إدارة مناطق ورسوم التوصيل",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إضافة" },
      { key: "update", label: "تعديل" },
      { key: "delete", label: "حذف" },
    ],
  },
  {
    key: "settings",
    label: "الإعدادات العامة",
    description: "إعدادات المتجر الأساسية",
    actions: [
      { key: "view", label: "عرض" },
      { key: "update", label: "تعديل" },
    ],
  },
  {
    key: "appearance",
    label: "المظهر",
    description: "تخصيص مظهر المتجر",
    actions: [
      { key: "view", label: "عرض" },
      { key: "update", label: "تعديل" },
    ],
  },
  {
    key: "billing",
    label: "الاشتراك والفوترة",
    description: "إدارة الاشتراك وطرق الدفع",
    actions: [
      { key: "view", label: "عرض" },
      { key: "update", label: "تعديل" },
    ],
  },
  {
    key: "staff",
    label: "الفريق والصلاحيات",
    description: "إدارة حسابات الموظفين والأدوار",
    actions: [
      { key: "view", label: "عرض" },
      { key: "create", label: "إضافة" },
      { key: "update", label: "تعديل" },
      { key: "delete", label: "حذف" },
    ],
  },
];

// ===== Default Permissions =====

export function getDefaultPermissions(): Permissions {
  const perms: any = {};
  for (const mod of PERMISSION_MODULES) {
    perms[mod.key] = { view: false, create: false, update: false, delete: false };
  }
  return perms as Permissions;
}

export function getFullPermissions(): Permissions {
  const perms: any = {};
  for (const mod of PERMISSION_MODULES) {
    perms[mod.key] = { view: true, create: true, update: true, delete: true };
  }
  return perms as Permissions;
}

// ===== Permission Checking =====

export function isStoreOwner(session: any): boolean {
  return session?.user?.role === "OWNER" || session?.user?.role === "ADMIN";
}

export function getSessionPermissions(session: any): Permissions | null {
  // OWNER and ADMIN always have full permissions
  if (isStoreOwner(session)) {
    return getFullPermissions();
  }

  // STAFF — read permissions from session
  if (session?.user?.role === "STAFF" && session?.user?.staffPermissions) {
    try {
      const perms = typeof session.user.staffPermissions === "string"
        ? JSON.parse(session.user.staffPermissions)
        : session.user.staffPermissions;
      return perms as Permissions;
    } catch {
      return getDefaultPermissions();
    }
  }

  return null;
}

export function hasPermission(
  session: any,
  module: PermissionModule,
  action: PermissionAction
): boolean {
  // OWNER and ADMIN bypass
  if (isStoreOwner(session)) return true;

  const perms = getSessionPermissions(session);
  if (!perms) return false;

  const modulePerm = perms[module];
  if (!modulePerm) return false;

  return !!modulePerm[action];
}

// ===== Navigation Filtering =====

interface NavItem {
  href: string;
  module: PermissionModule;
}

const NAV_MODULE_MAP: NavItem[] = [
  { href: "/dashboard", module: "dashboard" },
  { href: "/dashboard/catalog", module: "catalog" },
  { href: "/dashboard/orders", module: "orders" },
  { href: "/dashboard/marketing", module: "banners" },
  { href: "/dashboard/settings", module: "settings" },
];

export function filterNavItems(session: any, items: any[]) {
  if (isStoreOwner(session)) return items;

  const perms = getSessionPermissions(session);
  if (!perms) return [];

  return items.filter((item) => {
    const mapping = NAV_MODULE_MAP.find((m) => item.href === m.href || item.href.startsWith(m.href + "/"));
    if (!mapping) return true; // Allow items not in the map
    return perms[mapping.module]?.view;
  });
}
