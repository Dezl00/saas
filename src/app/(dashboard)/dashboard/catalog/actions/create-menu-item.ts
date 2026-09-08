"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath, revalidateTag } from "next/cache";
import { uploadImageToCloudinary } from "@/lib/upload";
import { hasPermission } from "@/lib/permissions";

export async function createMenuItem(formData: FormData) {
  const session = await auth();
  if (!session?.user) return { error: "غير مصرح لك" };
  if (!hasPermission(session, "catalog", "create")) return { error: "ليس لديك صلاحية لإضافة منتجات" };

  const targetStoreId = formData.get("storeId") as string;
  let storeIdToUse = session.user.storeId;
  if (targetStoreId === "DEFAULT_STORE" && session.user.role === "ADMIN") {
    storeIdToUse = "DEFAULT_STORE";
  } else if (!storeIdToUse) {
    return { error: "غير مصرح لك" };
  }

  if (storeIdToUse !== "DEFAULT_STORE") {
    const { checkProductLimit } = await import("@/lib/limits");
    const { allowed, limit } = await checkProductLimit(storeIdToUse);
    if (!allowed) {
      return { error: `لقد وصلت للحد الأقصى للأصناف (${limit} صنف) المسموح به في باقتك الحالية.` };
    }
  }

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const price = parseFloat(formData.get("price") as string);
  const categoryId = formData.get("categoryId") as string;
  const sortOrder = parseInt((formData.get("sortOrder") as string) || "0");
  let imageStr = formData.get("image") as string | File | null;
  if (imageStr && typeof imageStr !== "string" && imageStr.size > 0) {
    try {
      imageStr = await uploadImageToCloudinary(imageStr);
    } catch (e) {
      console.error("Upload error", e);
      return { error: "فشل رفع الصورة" };
    }
  } else if (typeof imageStr !== "string") {
    imageStr = null;
  }

  const sizesStr = formData.get("sizes") as string;
  const addonsStr = formData.get("addons") as string;
  
  let sizes: any[] = [];
  let addons: any[] = [];
  try {
    if (sizesStr) sizes = JSON.parse(sizesStr);
    if (addonsStr) addons = JSON.parse(addonsStr);
  } catch (e) {
    // Ignore invalid JSON
  }

  if (!name || isNaN(price) || !categoryId) {
    return { error: "الاسم، السعر، والقسم بيانات مطلوبة" };
  }

  try {
    // التأكد أن القسم يتبع متجر المستخدم
    const category = await prisma.category.findUnique({
      where: { id: categoryId }
    });

    if (category?.storeId !== storeIdToUse) {
      return { error: "القسم المحدد غير صحيح" };
    }

    await prisma.menuItem.create({
      data: {
        name,
        description,
        price,
        image: imageStr || null,
        sortOrder,
        categoryId,
        storeId: storeIdToUse,
        sizes: {
          create: sizes.filter(s => s.name && s.price).map(s => ({
            name: s.name,
            price: parseFloat(s.price),
          }))
        },
        addons: {
          create: addons.filter(a => a.name && a.price).map(a => ({
            name: a.name,
            price: parseFloat(a.price),
          }))
        }
      },
    });

    if (storeIdToUse === "DEFAULT_STORE") {
      revalidatePath("/admin/default-products");
    } else {
      revalidatePath("/dashboard/menu");
    }
    revalidateTag(`store-${storeIdToUse}`, "default");
    return { success: "تم إضافة الصنف بنجاح" };
  } catch (error: any) {
    console.error("Create Menu Item Error:", error);
    return { error: "حدث خطأ أثناء إضافة الصنف: " + (error.message || "", "default") };
  }
}
