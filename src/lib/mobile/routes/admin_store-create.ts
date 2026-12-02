import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

export async function POST(request: Request) {
  const auth = requireMobileAdmin(request);
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  const subdomain = String(body?.subdomain || "").trim().toLowerCase();
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6 || !/^[a-z0-9-]{3,30}$/.test(subdomain)) {
    return mobileError("تحقق من اسم المتجر والبريد وكلمة المرور والرابط المختصر", 400);
  }
  const [existingUser, existingStore] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.store.findUnique({ where: { subdomain }, select: { id: true } }),
  ]);
  if (existingUser) return mobileError("البريد الإلكتروني مستخدم بالفعل", 409);
  if (existingStore) return mobileError("الرابط المختصر مستخدم بالفعل", 409);
  const hashedPassword = await bcrypt.hash(password, 10);
  const store = await prisma.$transaction(async (tx) => {
    const owner = await tx.user.create({ data: { name: String(body.ownerName || "مدير المتجر"), email, password: hashedPassword, phone: body.phone ? String(body.phone) : null, role: "OWNER" } });
    return tx.store.create({ data: {
      name, userId: owner.id, subdomain, phone: body.phone ? String(body.phone) : null,
      whatsappNumber: body.whatsappNumber ? String(body.whatsappNumber) : null,
      address: body.address ? String(body.address) : null,
      primaryColor: body.primaryColor ? String(body.primaryColor) : "#000000",
      logo: body.logo ? String(body.logo) : null,
    }, select: { id: true, name: true, subdomain: true, status: true } });
  });
  return mobileOk({ store }, 201);
}
