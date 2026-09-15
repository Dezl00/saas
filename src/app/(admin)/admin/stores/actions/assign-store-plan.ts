"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function assignStorePlan(storeId: string, planId: string, copyright?: { enabled: boolean, name: string, url: string }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { error: "غير مصرح" };
  }

  try {
    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) return { error: "الباقة غير موجودة" };

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.durationDays);

    // Update Store Custom Copyright
    if (copyright) {
      await prisma.store.update({
        where: { id: storeId },
        data: {
          enableCustomCopyright: copyright.enabled,
          customCopyrightName: copyright.name,
          customCopyrightUrl: copyright.url,
        }
      });
    }

    await prisma.subscription.upsert({
      where: { storeId },
      update: {
        planId,
        status: "ACTIVE",
        startDate: new Date(),
        endDate,
      },
      create: {
        storeId,
        planId,
        status: "ACTIVE",
        startDate: new Date(),
        endDate,
      },
    });

    revalidatePath("/admin/stores");
    return { success: true };
  } catch (error) {
    console.error("Assign Store Plan Error:", error);
    return { error: "حدث خطأ أثناء تغيير الباقة" };
  }
}
