import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import { checkFeatureEnabled } from "@/lib/limits";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";
import { uploadUrlToCloudinary } from "@/lib/upload";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export const maxDuration = 60;

export async function POST(request: Request, context: { params: Promise<{ itemId: string }> }) {
  const auth = requireMobileStoreAuth(request, "catalog", "update");
  if ("response" in auth) return auth.response;
  const { itemId } = await context.params;
  try {
    if (!(await checkFeatureEnabled(auth.storeId, "ai"))) {
      return mobileError("ميزة الذكاء الاصطناعي غير متاحة في باقتك الحالية", 403, "PLAN_FEATURE_DISABLED");
    }
    const ip = await getClientIP();
    const rate = await checkRateLimit({ key: `ai_image_${auth.storeId}_${ip}`, limit: 5, windowMs: 60 * 60 * 1000 });
    if (!rate.success) return mobileError("تجاوزت الحد المسموح لتوليد الصور. حاول لاحقًا.", 429, "RATE_LIMITED");

    const item = await prisma.menuItem.findFirst({
      where: { id: itemId, storeId: auth.storeId },
      include: { category: true },
    });
    if (!item) return mobileError("الصنف غير موجود أو لا تملك صلاحية تعديله", 404);
    const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || "").split(",").map((key) => key.trim()).filter(Boolean);
    let description = `${item.name}, ${item.category?.name || "food"}, ${item.description || ""}`;
    if (keys.length) {
      try {
        const model = new GoogleGenerativeAI(keys[0]).getGenerativeModel({ model: "gemini-2.5-flash" });
        const result = await model.generateContent(`In no more than 20 English words, describe the physical ingredients and appearance of this food or drink. Translate the Arabic name accurately. Return only the description. Item: ${item.name}. Category: ${item.category?.name || "Food/Drink"}. Notes: ${item.description || "N/A"}.`);
        if (result.response.text().trim()) description = result.response.text().trim();
      } catch (error) {
        console.warn("Mobile image prompt enhancement failed", error);
      }
    }
    const prompt = `${description}, professional studio food photography, straight front view, isolated on pure white background, delicious, highly detailed, ultra realistic, 4k`;
    const seed = Math.floor(Math.random() * 100000);
    const generated = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=800&height=800&nologo=true&seed=${seed}&model=flux`;
    const image = await uploadUrlToCloudinary(generated);
    await prisma.menuItem.update({ where: { id: item.id }, data: { image } });
    return mobileOk({ image });
  } catch (error) {
    console.error("Mobile Item Image Generation Error:", error);
    return mobileError("فشل توليد صورة الصنف", 500, "IMAGE_GENERATION_FAILED");
  }
}
