import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getStoreLimits } from "@/lib/limits";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "staff", "view");
  if ("response" in authResult) return authResult.response;

  const [accounts, roles] = await Promise.all([
    prisma.staffAccount.findMany({
      where: { storeId: authResult.storeId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        username: true,
        isActive: true,
        roleId: true,
        lastLoginAt: true,
        role: { select: { id: true, name: true, permissions: true } },
      },
    }),
    prisma.staffRole.findMany({
      where: { storeId: authResult.storeId },
      select: { id: true, name: true, permissions: true },
    }),
  ]);

  return mobileOk({ accounts, roles });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "staff", "create");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;
  const body = await request.json().catch(() => null);

  if (body?.entity === "role") {
    const name = String(body?.name || "").trim();
    if (!name) return mobileError("اسم الدور مطلوب", 400);

    const role = await prisma.staffRole.create({
      data: {
        storeId,
        name,
        permissions: body?.permissions || {},
      },
      select: { id: true, name: true, permissions: true },
    });
    return mobileOk({ role }, 201);
  }

  // Enforce staff limit from plan
  const [limits, currentStaffCount] = await Promise.all([
    getStoreLimits(storeId),
    prisma.staffAccount.count({ where: { storeId } }),
  ]);
  if (limits.staff !== -1 && currentStaffCount >= limits.staff) {
    return mobileError(
      `لقد وصلت للحد الأقصى للموظفين (${limits.staff}) في باقتك الحالية.`,
      403,
      "PLAN_LIMIT_REACHED"
    );
  }

  const name = String(body?.name || "").trim();
  const username = String(body?.username || "").trim();
  const password = String(body?.password || "");
  const roleId = String(body?.roleId || "");

  if (!name || !username || password.length < 6 || !roleId) {
    return mobileError("الاسم واسم المستخدم وكلمة المرور (6+ أحرف) والدور مطلوبون", 400);
  }

  const [existing, role] = await Promise.all([
    prisma.staffAccount.findUnique({
      where: { storeId_username: { storeId, username } },
      select: { id: true },
    }),
    prisma.staffRole.findFirst({
      where: { id: roleId, storeId },
      select: { id: true },
    }),
  ]);

  if (existing) return mobileError("اسم المستخدم مستخدم بالفعل", 409);
  if (!role) return mobileError("الدور الوظيفي غير صحيح", 400);

  const hashedPassword = await bcrypt.hash(password, 10);
  const account = await prisma.staffAccount.create({
    data: {
      storeId,
      name,
      username,
      password: hashedPassword,
      roleId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      username: true,
      isActive: true,
      roleId: true,
    },
  });

  return mobileOk({ account }, 201);
}

export async function PATCH(request: Request) {
  const authResult = requireMobileStoreAuth(request, "staff", "update");
  if ("response" in authResult) return authResult.response;

  const { storeId } = authResult;
  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) return mobileError("المعرف مطلوب", 400);

  if (body?.entity === "role") {
    const data: Record<string, unknown> = {};
    if (body?.name) data.name = String(body.name).trim();
    if (body?.permissions) data.permissions = body.permissions;
    const updated = await prisma.staffRole.updateMany({
      where: { id, storeId },
      data,
    });
    if (updated.count === 0) return mobileError("الدور غير موجود", 404);
    return mobileOk({ id, ...data });
  }

  const data: Record<string, unknown> = {};
  if (body?.name !== undefined) data.name = String(body.name).trim();
  if (body?.isActive !== undefined) data.isActive = !!body.isActive;
  if (body?.roleId !== undefined) data.roleId = String(body.roleId);
  if (body?.password && String(body.password).length >= 6) {
    data.password = await bcrypt.hash(String(body.password), 10);
  }

  const updated = await prisma.staffAccount.updateMany({
    where: { id, storeId },
    data,
  });
  if (updated.count === 0) return mobileError("الحساب غير موجود", 404);

  return mobileOk({ id, updated: true });
}

export async function DELETE(request: Request) {
  const authResult = requireMobileStoreAuth(request, "staff", "delete");
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const entity = searchParams.get("entity");
  if (!id) return mobileError("المعرف مطلوب", 400);

  if (entity === "role") {
    const deleted = await prisma.staffRole.deleteMany({
      where: { id, storeId: authResult.storeId },
    });
    if (deleted.count === 0) return mobileError("الدور غير موجود", 404);
    return mobileOk({ id, deleted: true });
  }

  const deleted = await prisma.staffAccount.deleteMany({
    where: { id, storeId: authResult.storeId },
  });
  if (deleted.count === 0) return mobileError("الحساب غير موجود", 404);

  return mobileOk({ id, deleted: true });
}
