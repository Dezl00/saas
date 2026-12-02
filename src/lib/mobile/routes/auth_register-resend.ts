import { randomInt } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk } from "@/lib/mobile/auth";
import { forgotPasswordSchema } from "@/lib/validations";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";
import { sendOTP } from "@/lib/email";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return mobileError("البريد الإلكتروني غير صحيح", 400);
  const email = parsed.data.email.toLowerCase();
  const ip = await getClientIP();
  const limit = await checkRateLimit({ key: `mobile_register_resend:${email}_${ip}`, limit: 3, windowMs: 15 * 60 * 1000 });
  if (!limit.success) return mobileError("محاولات كثيرة. انتظر قليلًا قبل طلب كود جديد.", 429, "RATE_LIMITED");
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true, isVerified: true } });
  if (!user || user.role !== "OWNER" || user.isVerified) return mobileOk({ sent: true });
  const otpCode = String(randomInt(100000, 1000000));
  await prisma.user.update({ where: { id: user.id }, data: { otpCode, otpExpiry: new Date(Date.now() + 15 * 60 * 1000) } });
  if (!(await sendOTP(email, otpCode))) return mobileError("تعذر إرسال كود التحقق، حاول مرة أخرى", 503, "OTP_SEND_FAILED");
  return mobileOk({ sent: true });
}
