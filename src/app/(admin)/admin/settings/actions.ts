"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function updatePlatformSettings(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "غير مصرح" };

  const name = formData.get("name") as string;
  const supportWhatsapp = formData.get("supportWhatsapp") as string;
  const enableEmailOtp = formData.get("enableEmailOtp") === "true";
  const enablePhoneOtp = formData.get("enablePhoneOtp") === "true";
  
  // Kashier Settings
  const kashierEnabled = formData.get("kashierEnabled") === "true";
  const kashierMode = formData.get("kashierMode") as string || "test";
  const kashierMid = formData.get("kashierMid") as string || "";
  const kashierApiKey = formData.get("kashierApiKey") as string || "";
  const kashierSecret = formData.get("kashierSecret") as string || "";
  
  let logoStr: string | File | null | undefined = formData.get("logo") as string | File | null;
  if (logoStr && typeof logoStr !== "string" && logoStr.size > 0) {
    const { uploadImageToCloudinary } = await import("@/lib/upload");
    try {
      logoStr = await uploadImageToCloudinary(logoStr);
    } catch (e) {
      console.error("Upload error", e);
      return { error: "فشل رفع الصورة" };
    }
  } else if (typeof logoStr !== "string") {
    logoStr = undefined; // Do not update if no new file is provided
  }

  if (!name) return { error: "اسم المنصة مطلوب" };

  await prisma.platformSetting.upsert({
    where: { id: "1" },
    update: { 
      name, 
      supportWhatsapp,
      enableEmailOtp,
      enablePhoneOtp,
      kashierEnabled,
      kashierMode,
      kashierMid,
      kashierApiKey,
      kashierSecret,
      ...(logoStr !== undefined ? { logo: logoStr as string } : {}) 
    },
    create: { 
      id: "1", 
      name, 
      supportWhatsapp,
      enableEmailOtp,
      enablePhoneOtp,
      kashierEnabled,
      kashierMode,
      kashierMid,
      kashierApiKey,
      kashierSecret,
      logo: (logoStr as string) || "" 
    },
  });

  revalidatePath("/");
  return { success: true };
}

export async function updateAdminPassword(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return { error: "غير مصرح" };

  const password = formData.get("password") as string;
  if (!password || password.length < 6) return { error: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" };
  
  await prisma.user.update({
    where: { id: session.user.id },
    data: { password }
  });

  return { success: true };
}
