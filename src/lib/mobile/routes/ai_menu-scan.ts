import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import { checkFeatureEnabled, checkProductLimit } from "@/lib/limits";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";
import { mobileError, mobileOk, requireMobileAuth, requireMobileStoreAuth } from "@/lib/mobile/auth";

const MENU_PROMPT = `اقرأ صورة قائمة الطعام واستخرج الأقسام والأصناف والأسعار بدقة. أرجع JSON فقط بهذا الشكل: {"categories":[{"name":"المشويات","items":[{"name":"كباب","description":"","price":100,"sizes":[{"name":"كبير","price":150}]}]}]}. اجعل السعر رقمًا بدون رمز العملة، وضع الأحجام في sizes، واترك الوصف فارغًا عند غيابه.`;

export const maxDuration = 60;

async function resolveTarget(request: Request, targetStoreId?: string) {
  const user = requireMobileAuth(request);
  if ("response" in user) return { errorResponse: user.response } as const;
  if (user.user.role === "ADMIN") {
    if (targetStoreId && targetStoreId !== "DEFAULT_STORE") return { errorResponse: mobileError("يمكن للإدارة استيراد قائمة النظام فقط من هذه الشاشة", 403) } as const;
    return { user: user.user, storeId: "DEFAULT_STORE", isAdmin: true } as const;
  }
  const store = requireMobileStoreAuth(request, "catalog", targetStoreId ? "create" : "create");
  if ("response" in store) return { errorResponse: store.response } as const;
  if (targetStoreId) return { errorResponse: mobileError("لا يمكن تغيير المتجر الهدف", 403) } as const;
  return { user: user.user, storeId: store.storeId, isAdmin: false } as const;
}

export async function POST(request: Request): Promise<Response> {
  const isMultipart = request.headers.get("content-type")?.toLowerCase().includes("multipart/form-data") ?? false;
  if (isMultipart) return scanImage(request);
  return importParsedMenu(request);
}

async function scanImage(request: Request): Promise<Response> {
  const target = await resolveTarget(request);
  if ("errorResponse" in target && target.errorResponse) return target.errorResponse;
  if (!target.isAdmin && !(await checkFeatureEnabled(target.storeId, "ai"))) return mobileError("ميزة الذكاء الاصطناعي غير متاحة في باقتك الحالية", 403, "PLAN_FEATURE_DISABLED");
  const ip = await getClientIP();
  const limit = await checkRateLimit({ key: `ai_scan_${target.storeId}_${ip}`, limit: 5, windowMs: 60 * 60 * 1000 });
  if (!limit.success) return mobileError("تم تجاوز الحد المسموح من طلبات الذكاء الاصطناعي. حاول لاحقًا.", 429, "RATE_LIMITED");
  const form = await request.formData();
  const file = form.get("image");
  if (!(file instanceof File) || !file.type.startsWith("image/")) return mobileError("اختر صورة قائمة بصيغة صالحة", 400);
  if (file.size > 15 * 1024 * 1024) return mobileError("حجم الصورة يجب ألا يتجاوز 15 ميجابايت", 413);
  const keys = (process.env.GEMINI_API_KEYS || "").split(",").map((k) => k.trim()).filter(Boolean);
  if (!keys.length) return mobileError("خدمة الذكاء الاصطناعي غير مهيأة", 503, "AI_NOT_CONFIGURED");
  const imageData = Buffer.from(await file.arrayBuffer()).toString("base64");
  let text = ""; let lastError: any;
  for (const apiKey of keys) {
    try {
      const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({ model: "gemini-2.5-flash" });
      const result = await model.generateContent([MENU_PROMPT, { inlineData: { data: imageData, mimeType: file.type } }]);
      text = result.response.text(); break;
    } catch (error: any) {
      lastError = error; const message = String(error?.message || "");
      if (message.includes("429") || message.toLowerCase().includes("quota") || message.includes("API_KEY_INVALID")) continue;
      break;
    }
  }
  if (!text) {
    const message = String(lastError?.message || "");
    return mobileError(message.includes("429") || message.toLowerCase().includes("quota") ? "تم استهلاك حصة الذكاء الاصطناعي. حاول لاحقًا." : "تعذر تحليل القائمة الآن", message.includes("429") ? 429 : 503, "AI_SCAN_FAILED");
  }
  try {
    const parsed = JSON.parse(text.replace(/```json/gi, "").replace(/```/g, "").trim());
    if (!Array.isArray(parsed?.categories) || !parsed.categories.some((c: any) => Array.isArray(c?.items) && c.items.length)) return mobileError("لم يتم استخراج أصناف من الصورة", 422, "NO_MENU_ITEMS");
    return mobileOk({ menu: parsed });
  } catch { return mobileError("تعذر قراءة نتيجة تحليل القائمة", 502, "AI_RESPONSE_INVALID"); }
}

async function importParsedMenu(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const target = await resolveTarget(request, body?.targetStoreId ? String(body.targetStoreId) : undefined);
  if ("errorResponse" in target && target.errorResponse) return target.errorResponse;
  if (!target.isAdmin && !(await checkFeatureEnabled(target.storeId, "ai"))) return mobileError("ميزة الذكاء الاصطناعي غير متاحة في باقتك الحالية", 403, "PLAN_FEATURE_DISABLED");
  const categories = Array.isArray(body?.categories) ? body.categories : [];
  const rows = categories.flatMap((c: any) => Array.isArray(c?.items) ? c.items.filter((i: any) => i?.selected !== false).map((item: any) => ({ category: String(c?.name || "").trim(), item })) : []);
  const valid = rows.filter(({ category, item }: any) => category && item?.name && Number.isFinite(Number(item.price)) && Number(item.price) >= 0);
  if (!valid.length) return mobileError("حدد صنفًا واحدًا على الأقل للاستيراد", 400);
  if (!target.isAdmin) {
    const limit = await checkProductLimit(target.storeId, valid.length);
    if (!limit.allowed) return mobileError(`لا يمكن إضافة هذه الأصناف؛ الحد المتاح في باقتك هو ${limit.limit}.`, 403, "PLAN_LIMIT_REACHED");
  }
  let added = 0;
  await prisma.$transaction(async (tx) => {
    const categoryMap = new Map((await tx.category.findMany({ where: { storeId: target.storeId }, select: { id: true, name: true } })).map((c) => [c.name.toLocaleLowerCase(), c.id]));
    for (const { category, item } of valid) {
      const categoryKey = category.toLocaleLowerCase();
      let categoryId = categoryMap.get(categoryKey);
      if (!categoryId) {
        const created = await tx.category.create({ data: { storeId: target.storeId, name: category } });
        categoryId = created.id; categoryMap.set(categoryKey, categoryId);
      }
      const sizes = Array.isArray(item.sizes) ? item.sizes.filter((s: any) => s?.name && Number.isFinite(Number(s.price))).map((s: any) => ({ name: String(s.name), price: Number(s.price) })) : [];
      await tx.menuItem.create({ data: { storeId: target.storeId, categoryId, name: String(item.name).trim(), description: item.description ? String(item.description) : null, price: Number(item.price), isAvailable: true, sizes: sizes.length ? { create: sizes } : undefined } });
      added++;
    }
  });
  return mobileOk({ addedCount: added });
}
