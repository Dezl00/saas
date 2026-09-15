"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function resetOrdersAction() {
  try {
    const session = await auth();
    if (!session?.user?.storeId) {
      return { error: "غير مصرح لك بالقيام بهذا الإجراء" };
    }

    // Delete all orders for this store
    await prisma.order.deleteMany({
      where: {
        storeId: session.user.storeId
      }
    });

    revalidatePath("/dashboard/orders");
    
    return { success: "تم حذف جميع الطلبات بنجاح" };
  } catch (error) {
    console.error("Reset Orders Error:", error);
    return { error: "حدث خطأ أثناء حذف الطلبات" };
  }
}
