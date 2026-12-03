import { prisma } from "@/lib/prisma";
import { checkFeatureEnabled } from "@/lib/limits";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "settings", "view");
  if ("response" in authResult) return authResult.response;
  const [domains, canUseDomain] = await Promise.all([
    prisma.domain.findMany({ where: { storeId: authResult.storeId }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, status: true, dnsRecords: true, verifiedAt: true, sslIssuedAt: true, createdAt: true } }),
    checkFeatureEnabled(authResult.storeId, "customDomain"),
  ]);
  return mobileOk({ domains, canUseDomain });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "settings", "update");
  if ("response" in authResult) return authResult.response;
  if (!(await checkFeatureEnabled(authResult.storeId, "customDomain"))) return mobileError("ميزة الدومين الخاص غير متاحة في باقتك الحالية", 403, "PLAN_FEATURE_DISABLED");
  const body = await request.json().catch(() => null);
  const name = String(body?.domain || "").trim().replace(/^(https?:\/\/)?/i, "").replace(/\/$/, "").toLowerCase();
  if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(name)) return mobileError("صيغة الدومين غير صحيحة", 400);
  if (await prisma.domain.findUnique({ where: { name }, select: { id: true } })) return mobileError("هذا الدومين مربوط بمتجر آخر", 409);

  const token = process.env.VERCEL_ACCESS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  let dnsRecords: Record<string, string> = { cname: "almenu.pro", a: "76.76.21.21" };
  if (token && projectId) {
    const response = await fetch(`https://api.vercel.com/v10/projects/${projectId}/domains`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      return mobileError(error?.error?.message || "تعذر إضافة الدومين في Vercel", 400);
    }
    const config = await fetch(`https://api.vercel.com/v6/domains/${name}/config`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()).catch(() => null);
    if (!config?.misconfigured) dnsRecords = { cname: "cname.vercel-dns.com", a: "76.76.21.21" };
  }
  const domain = await prisma.domain.create({ data: { name, storeId: authResult.storeId, status: "WAITING_DNS", dnsRecords }, select: { id: true, name: true, status: true, dnsRecords: true, createdAt: true } });
  return mobileOk({ domain }, 201);
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "settings", "update");
  if ("response" in authResult) return authResult.response;
  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف الدومين مطلوب", 400);
  const domain = await prisma.domain.findFirst({ where: { id, storeId: authResult.storeId } });
  if (!domain) return mobileError("الدومين غير موجود", 404);
  const token = process.env.VERCEL_ACCESS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token || !projectId) return mobileError("إعدادات Vercel غير مكتملة", 503);
  const response = await fetch(`https://api.vercel.com/v6/domains/${domain.name}/config`, { headers: { Authorization: `Bearer ${token}` } });
  const config = await response.json().catch(() => null);
  if (!response.ok || config?.misconfigured) return mobileError("إعدادات DNS غير صحيحة بعد", 409);
  const updated = await prisma.domain.update({ where: { id }, data: { status: "CONNECTED", verifiedAt: new Date() }, select: { id: true, name: true, status: true, verifiedAt: true } });
  return mobileOk({ domain: updated });
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "settings", "update");
  if ("response" in authResult) return authResult.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return mobileError("معرف الدومين مطلوب", 400);
  const domain = await prisma.domain.findFirst({ where: { id, storeId: authResult.storeId } });
  if (!domain) return mobileError("الدومين غير موجود", 404);
  const token = process.env.VERCEL_ACCESS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (token && projectId) {
    await fetch(`https://api.vercel.com/v9/projects/${projectId}/domains/${domain.name}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
    if (domain.name.split(".").length === 2) await fetch(`https://api.vercel.com/v9/projects/${projectId}/domains/www.${domain.name}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  }
  await prisma.domain.delete({ where: { id } });
  return mobileOk({ id, deleted: true });
}
