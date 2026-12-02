import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const auth = requireMobileAdmin(request);
  if ("response" in auth) return auth.response;
  const methods = await prisma.platformPaymentMethod.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return mobileOk({ methods });
}

export async function POST(request: Request) {
  const auth = requireMobileAdmin(request);
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const accountInfo = String(body?.accountInfo || "").trim();
  if (!name || !accountInfo) return mobileError("اسم وسيلة الدفع وبيانات الحساب مطلوبان", 400);
  const method = await prisma.platformPaymentMethod.create({ data: {
    name, accountInfo, instructions: body?.instructions ? String(body.instructions) : null,
    logo: body?.logo ? String(body.logo) : null, qrCode: body?.qrCode ? String(body.qrCode) : null,
    isActive: body?.isActive !== false, sortOrder: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
  } });
  return mobileOk({ method }, 201);
}

export async function PATCH(request: Request) {
  const auth = requireMobileAdmin(request);
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف وسيلة الدفع مطلوب", 400);
  const data: Record<string, unknown> = {};
  for (const key of ["name", "accountInfo", "instructions", "logo", "qrCode"] as const) if (body[key] !== undefined) data[key] = body[key] === "" ? null : String(body[key]);
  if (body.isActive !== undefined) data.isActive = !!body.isActive;
  if (body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))) data.sortOrder = Number(body.sortOrder);
  const method = await prisma.platformPaymentMethod.update({ where: { id }, data });
  return mobileOk({ method });
}

export async function DELETE(request: Request) {
  const auth = requireMobileAdmin(request);
  if ("response" in auth) return auth.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return mobileError("معرف وسيلة الدفع مطلوب", 400);
  const count = await prisma.paymentRequest.count({ where: { methodId: id } });
  if (count) return mobileError("لا يمكن حذف وسيلة مرتبطة بطلبات دفع؛ يمكنك إيقافها", 409);
  await prisma.platformPaymentMethod.delete({ where: { id } });
  return mobileOk({ id, deleted: true });
}
