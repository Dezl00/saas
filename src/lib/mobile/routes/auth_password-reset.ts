import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk } from "@/lib/mobile/auth";
import { checkRateLimit, getClientIP } from "@/lib/rate-limit";
import { sendPasswordResetOTP } from "@/lib/email";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return mobileError(parsed.error.issues[0]?.message || "البريد الإلكتروني غير صحيح", 400);
  const email = parsed.data.email.toLowerCase();
  const ip = await getClientIP();
  const ipLimit = await checkRateLimit({ key: `forgot_ip:${ip}`, limit: 5, windowMs: 30 * 60 * 1000 });
  const emailLimit = await checkRateLimit({ key: `forgot_email:${email}`, limit: 3, windowMs: 10 * 60 * 1000 });
  if (!ipLimit.success || !emailLimit.success) return mobileError("محاولات كثيرة. يرجى المحاولة بعد قليل.", 429, "RATE_LIMITED");

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  // Respond the same whether the email exists or not to avoid account enumeration.
  if (!user) return mobileOk({ email, challengeSent: true });
  const otpCode = String(randomInt(100000, 1000000));
  const otpExpiry = new Date(Date.now() + 15 * 60 * 1000);
  await prisma.user.update({ where: { email }, data: { otpCode, otpExpiry } });
  if (!(await sendPasswordResetOTP(email, otpCode))) {
    await prisma.user.update({ where: { email }, data: { otpCode: null, otpExpiry: null } });
    return mobileError("تعذر إرسال كود التحقق. حاول لاحقًا.", 503, "OTP_SEND_FAILED");
  }
  return mobileOk({ email, challengeSent: true });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) return mobileError(parsed.error.issues[0]?.message || "بيانات إعادة التعيين غير صحيحة", 400);
  const { email, otpCode, password } = parsed.data;
  const ip = await getClientIP();
  const limit = await checkRateLimit({ key: `reset_password:${email}_${ip}`, limit: 5, windowMs: 15 * 60 * 1000 });
  if (!limit.success) return mobileError("محاولات كثيرة. يرجى الانتظار قبل المحاولة مرة أخرى.", 429, "RATE_LIMITED");
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, otpCode: true, otpExpiry: true } });
  if (!user || user.otpCode !== otpCode) return mobileError("كود التحقق غير صحيح", 400, "INVALID_OTP");
  if (user.otpExpiry && user.otpExpiry < new Date()) return mobileError("انتهت صلاحية كود التحقق", 400, "OTP_EXPIRED");
  const hashedPassword = await bcrypt.hash(password, 10);
  await prisma.user.update({ where: { id: user.id }, data: { password: hashedPassword, otpCode: null, otpExpiry: null, isVerified: true } });
  return mobileOk({ passwordReset: true });
}
