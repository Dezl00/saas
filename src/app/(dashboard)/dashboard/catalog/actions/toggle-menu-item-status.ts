"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath, revalidateTag } from "next/cache";
import { hasPermission } from "@/lib/permissions";

export async function toggleMenuItemStatus(menuItemId: string, currentStatus: boolean, targetStoreId?: string) {
  const session = await auth();
  if (!session?.user) return { error: "غير مصرح لك" };
  if (!hasPermission(session, "catalog", "update")) return { error: "ليس لديك صلاحية لتعديل منتجات" };

  let storeIdToUse = session.user.storeId;
  if (targetStoreId === "DEFAULT_STORE" && session.user.role === "ADMIN") {
    storeIdToUse = "DEFAULT_STORE";
  } else if (!storeIdToUse) {
    return { error: "غير مصرح لك" };
  }

  try {
    const item = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
    });

    if (item?.storeId !== storeIdToUse) {
      return { error: "غير مصرح لك بتعديل هذا الصنف" };
    }

    await prisma.menuItem.update({
      where: { id: menuItemId },
      data: { isAvailable: !currentStatus },
    });

    if (storeIdToUse === "DEFAULT_STORE") {
      revalidatePath("/admin/default-products");
    } else {
      revalidatePath("/dashboard/menu");
    }
    (revalidateTag as any)(`store-${storeIdToUse}`, "default");
    (revalidateTag as any)(`store-catalog-v2-${storeIdToUse}`, "default");
    return { success: "تم تحديث حالة الصنف" };
  } catch (error) {
    console.error("Toggle Menu Item Error:", error);
    return { error: "حدث خطأ أثناء تحديث الصنف" };
  }
}
