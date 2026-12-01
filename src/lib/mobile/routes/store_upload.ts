import { uploadImageToCloudinary } from "@/lib/upload";
import { mobileError, mobileOk, requireMobileAuth } from "@/lib/mobile/auth";

export async function POST(request: Request) {
  const authResult = requireMobileAuth(request);
  if ("response" in authResult) return authResult.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file || typeof file.arrayBuffer !== "function") {
      return mobileError("الرجاء إرفاق صورة صالحة", 400);
    }

    const url = await uploadImageToCloudinary(file);
    return mobileOk({ url }, 201);
  } catch (error: any) {
    console.error("Mobile Upload Error:", error);
    return mobileError(error?.message || "فشل رفع الصورة", 400);
  }
}
