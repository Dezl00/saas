import { mobileError } from "@/lib/mobile/auth";
import * as authLogin from "@/lib/mobile/routes/auth_login";
import * as authRefresh from "@/lib/mobile/routes/auth_refresh";
import * as authRegister from "@/lib/mobile/routes/auth_register";
import * as authPasswordReset from "@/lib/mobile/routes/auth_password-reset";
import * as authRegisterVerify from "@/lib/mobile/routes/auth_register-verify";
import * as authRegisterResend from "@/lib/mobile/routes/auth_register-resend";
import * as bootstrap from "@/lib/mobile/routes/bootstrap";
import * as sync from "@/lib/mobile/routes/sync";
import * as storeDashboard from "@/lib/mobile/routes/store_dashboard";
import * as storeOrders from "@/lib/mobile/routes/store_orders";
import * as storeOrderDetail from "@/lib/mobile/routes/store_orders_order-detail";
import * as storeCategories from "@/lib/mobile/routes/store_categories";
import * as storeItems from "@/lib/mobile/routes/store_items";
import * as storeBanners from "@/lib/mobile/routes/store_banners";
import * as storeCoupons from "@/lib/mobile/routes/store_coupons";
import * as storeBranches from "@/lib/mobile/routes/store_branches";
import * as storeDeliveryAreas from "@/lib/mobile/routes/store_delivery-areas";
import * as storeSettings from "@/lib/mobile/routes/store_settings";
import * as storeStaff from "@/lib/mobile/routes/store_staff";
import * as storeBilling from "@/lib/mobile/routes/store_billing";
import * as storeUpload from "@/lib/mobile/routes/store_upload";
import * as storePushNotifications from "@/lib/mobile/routes/store_push-notifications";
import * as storeDomains from "@/lib/mobile/routes/store_domains";
import * as storeResetOrders from "@/lib/mobile/routes/store_reset-orders";
import * as storeOnboarding from "@/lib/mobile/routes/store_onboarding";
import * as adminStats from "@/lib/mobile/routes/admin_stats";
import * as adminUsers from "@/lib/mobile/routes/admin_users";
import * as adminStores from "@/lib/mobile/routes/admin_stores";
import * as adminPlans from "@/lib/mobile/routes/admin_plans";
import * as adminPaymentRequests from "@/lib/mobile/routes/admin_payment-requests";
import * as adminAppearance from "@/lib/mobile/routes/admin_appearance";
import * as adminSettings from "@/lib/mobile/routes/admin_settings";
import * as adminSearch from "@/lib/mobile/routes/admin_search";
import * as adminNotifications from "@/lib/mobile/routes/admin_notifications";
import * as adminPaymentMethods from "@/lib/mobile/routes/admin_payment-methods";
import * as adminStoreCreate from "@/lib/mobile/routes/admin_store-create";
import * as adminDefaultProducts from "@/lib/mobile/routes/admin_default-products";
import * as aiMenuScan from "@/lib/mobile/routes/ai_menu-scan";
import * as storeItemsBulk from "@/lib/mobile/routes/store_items-bulk";
import * as storeItemGenerateImage from "@/lib/mobile/routes/store_item-generate-image";
import * as storeCategoriesReorder from "@/lib/mobile/routes/store_categories-reorder";
import * as storeMenuExport from "@/lib/mobile/routes/store_menu-export";
import * as storeMenuImportPreview from "@/lib/mobile/routes/store_menu-import-preview";
import * as storeMenuImportConfirm from "@/lib/mobile/routes/store_menu-import-confirm";

type HandlerModule = {
  GET?: (req: Request, ctx?: any) => Promise<Response>;
  POST?: (req: Request, ctx?: any) => Promise<Response>;
  PATCH?: (req: Request, ctx?: any) => Promise<Response>;
  DELETE?: (req: Request, ctx?: any) => Promise<Response>;
};

const ROUTE_MAP: Record<string, HandlerModule> = {
  "auth/login": authLogin,
  "auth/refresh": authRefresh,
  "auth/register": authRegister,
  "auth/register/verify": authRegisterVerify,
  "auth/register/resend": authRegisterResend,
  "auth/password-reset": authPasswordReset,
  "bootstrap": bootstrap,
  "sync": sync,
  "store/dashboard": storeDashboard,
  "store/orders": storeOrders,
  "store/categories": storeCategories,
  "store/categories/reorder": storeCategoriesReorder,
  "store/items": storeItems,
  "store/items/bulk": storeItemsBulk,
  "store/menu-export": storeMenuExport,
  "store/menu-import/preview": storeMenuImportPreview,
  "store/menu-import/confirm": storeMenuImportConfirm,
  "store/banners": storeBanners,
  "store/coupons": storeCoupons,
  "store/branches": storeBranches,
  "store/delivery-areas": storeDeliveryAreas,
  "store/settings": storeSettings,
  "store/staff": storeStaff,
  "store/billing": storeBilling,
  "store/upload": storeUpload,
  "store/push-notifications": storePushNotifications,
  "store/domains": storeDomains,
  "store/reset-orders": storeResetOrders,
  "store/onboarding": storeOnboarding,
  "admin/stats": adminStats,
  "admin/users": adminUsers,
  "admin/stores": adminStores,
  "admin/plans": adminPlans,
  "admin/payment-requests": adminPaymentRequests,
  "admin/appearance": adminAppearance,
  "admin/settings": adminSettings,
  "admin/search": adminSearch,
  "admin/notifications": adminNotifications,
  "admin/payment-methods": adminPaymentMethods,
  "admin/store-create": adminStoreCreate,
  "admin/default-products": adminDefaultProducts,
  "menu/ai-scan": aiMenuScan,
};

async function dispatch(
  request: Request,
  context: { params: Promise<{ slug: string[] }> },
  method: "GET" | "POST" | "PATCH" | "DELETE"
) {
  const { slug } = await context.params;
  const path = slug.join("/");

  // Dynamic route: store/orders/:orderId
  if (slug.length === 3 && slug[0] === "store" && slug[1] === "orders") {
    if (method !== "GET" && method !== "PATCH") return mobileError("Method not allowed", 405);
    return storeOrderDetail[method](request, { params: Promise.resolve({ orderId: slug[2] }) });
  }

  if (slug.length === 4 && slug[0] === "store" && slug[1] === "items" && slug[3] === "generate-image") {
    if (method !== "POST") return mobileError("Method not allowed", 405);
    return storeItemGenerateImage.POST(request, { params: Promise.resolve({ itemId: slug[2] }) });
  }

  const mod = ROUTE_MAP[path];
  if (!mod) return mobileError("Endpoint not found", 404);

  const handler = mod[method];
  if (!handler) return mobileError("Method not allowed", 405);

  return handler(request);
}

export async function GET(request: Request, context: { params: Promise<{ slug: string[] }> }) {
  return dispatch(request, context, "GET");
}

export async function POST(request: Request, context: { params: Promise<{ slug: string[] }> }) {
  return dispatch(request, context, "POST");
}

export async function PATCH(request: Request, context: { params: Promise<{ slug: string[] }> }) {
  return dispatch(request, context, "PATCH");
}

export async function DELETE(request: Request, context: { params: Promise<{ slug: string[] }> }) {
  return dispatch(request, context, "DELETE");
}
