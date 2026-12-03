import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "settings", "update");
  if ("response" in authResult) return authResult.response;
  const body = await request.json().catch(() => null);
  if (body?.confirm !== "DELETE_ALL_ORDERS") return mobileError("تأكيد حذف الطلبات مطلوب", 400);
  const result = await prisma.order.deleteMany({ where: { storeId: authResult.storeId } });
  return mobileOk({ deletedCount: result.count });
}
