import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";
import { deleteImageFromCloudinary } from "@/lib/upload";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const q = searchParams.get("q")?.trim();
  const limitParam = parseInt(searchParams.get("limit") || "20", 10);
  const limit = Math.min(Math.max(Number.isNaN(limitParam) ? 20 : limitParam, 1), 50);

  const where: any = { role: "OWNER" };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      isVerified: true,
      createdAt: true,
      store: { select: { id: true, name: true, subdomain: true, status: true } },
    },
  });

  const hasMore = users.length > limit;
  const items = hasMore ? users.slice(0, limit) : users;

  return mobileOk({
    users: items,
    nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
    hasMore,
  });
}

export async function PATCH(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("معرف المستخدم مطلوب", 400);

  const data: Record<string, unknown> = {};
  if (body?.status === "ACTIVE" || body?.status === "SUSPENDED") {
    data.status = body.status;
  }
  if (body?.password && String(body.password).length >= 6) {
    data.password = await bcrypt.hash(String(body.password), 10);
  }

  if (Object.keys(data).length === 0) {
    return mobileError("لا توجد بيانات للتحديث", 400);
  }

  await prisma.user.update({
    where: { id },
    data,
    select: { id: true },
  });

  return mobileOk({ id, updated: true });
}

export async function DELETE(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return mobileError("معرف المستخدم مطلوب", 400);

  const user = await prisma.user.findFirst({
    where: { id, role: { not: "ADMIN" } },
    include: { store: { include: { categories: true, menuItems: true, banners: true, paymentRequests: true, pushCampaigns: true } } },
  });
  if (!user) return mobileError("المستخدم غير موجود", 404);
  const imageUrls = [
    user.store?.logo,
    ...((user.store?.categories || []).map((row) => row.image)),
    ...((user.store?.menuItems || []).map((row) => row.image)),
    ...((user.store?.banners || []).map((row) => row.image)),
    ...((user.store?.paymentRequests || []).map((row) => row.receiptImage)),
    ...((user.store?.pushCampaigns || []).map((row) => row.image)),
  ].filter((url): url is string => Boolean(url));
  await prisma.user.delete({ where: { id: user.id } });
  await Promise.allSettled(imageUrls.map((url) => deleteImageFromCloudinary(url)));

  return mobileOk({ id, deleted: true });
}
