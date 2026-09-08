"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { hasPermission } from "@/lib/permissions";

export async function updateBanner(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) {
    return { error: "غير مصرح لك بالقيام بهذه العملية" };
  }
  if (!hasPermission(session, "banners", "update")) return { error: "ليس لديك صلاحية لتعديل بانرات" };

  const id = formData.get("id") as string;
  const title = formData.get("title") as string;
  const link = formData.get("link") as string;
  const imageFile = formData.get("image") as File;
  const sortOrder = parseInt((formData.get("sortOrder") as string) || "0");
  const isActive = formData.get("isActive") === "true";

  try {
    const banner = await prisma.storeBanner.findUnique({
      where: { id },
    });

    if (!banner || banner.storeId !== session.user.storeId) {
      return { error: "البانر غير موجود" };
    }

    let imageUrl = banner.image;
    if (imageFile && imageFile.size > 0) {
      const { uploadImageToCloudinary } = await import('@/lib/upload');
      imageUrl = await uploadImageToCloudinary(imageFile);
    }

    await prisma.storeBanner.update({
      where: { id },
      data: {
        image: imageUrl,
        title: title || null,
        link: link || null,
        sortOrder,
        isActive,
      },
    });

    
    revalidatePath("/dashboard/banners");
    return { success: "تم تحديث البانر بنجاح" };
  } catch (error) {
    console.error("Update Banner Error:", error);
    return { error: "حدث خطأ أثناء تحديث البانر" };
  }
}
