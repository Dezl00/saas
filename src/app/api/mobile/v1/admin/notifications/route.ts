import { prisma } from "@/lib/prisma";
import { mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const [notifications, unreadCount] = await Promise.all([
    prisma.adminNotification.findMany({
      take: 30,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        link: true,
        isRead: true,
        createdAt: true,
      },
    }),
    prisma.adminNotification.count({ where: { isRead: false } }),
  ]);

  return mobileOk({ notifications, unreadCount });
}

export async function PATCH(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const body = await request.json().catch(() => null);
  const id = body?.id ? String(body.id) : null;

  if (id) {
    await prisma.adminNotification.update({
      where: { id },
      data: { isRead: true },
      select: { id: true },
    });
  } else {
    await prisma.adminNotification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
  }

  return mobileOk({ updated: true });
}
