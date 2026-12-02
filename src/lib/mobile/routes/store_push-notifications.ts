import webpush from "web-push";
import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileStoreAuth(request, "pushNotifications", "view");
  if ("response" in authResult) return authResult.response;
  const [campaigns, subscribersCount] = await Promise.all([
    prisma.pushCampaign.findMany({
      where: { storeId: authResult.storeId },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, title: true, body: true, image: true, link: true, targetCount: true, successCount: true, failureCount: true, createdAt: true },
    }),
    prisma.pushSubscriber.count({ where: { storeId: authResult.storeId } }),
  ]);
  return mobileOk({ campaigns, subscribersCount });
}

export async function POST(request: Request) {
  const authResult = requireMobileStoreAuth(request, "pushNotifications", "create");
  if ("response" in authResult) return authResult.response;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return mobileError("خدمة الإشعارات غير مهيأة", 503, "PUSH_NOT_CONFIGURED");

  const body = await request.json().catch(() => null);
  const title = String(body?.title || "").trim();
  const message = String(body?.body || "").trim();
  if (!title || !message) return mobileError("عنوان الإشعار ونصه مطلوبان", 400);

  const store = await prisma.store.findUnique({ where: { id: authResult.storeId }, select: { subdomain: true, domains: { select: { name: true }, take: 1 } } });
  if (!store) return mobileError("المتجر غير موجود", 404);
  const subscribers = await prisma.pushSubscriber.findMany({ where: { storeId: authResult.storeId } });
  if (!subscribers.length) return mobileError("لا يوجد مشتركون في إشعارات المتجر بعد", 404, "NO_SUBSCRIBERS");

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", publicKey, privateKey);
  const url = String(body?.link || "").trim() || `https://${store.domains[0]?.name || `${store.subdomain}.almenu.pro`}`;
  let successCount = 0;
  let failureCount = 0;
  await Promise.allSettled(subscribers.map(async (subscriber) => {
    try {
      await webpush.sendNotification({ endpoint: subscriber.endpoint, keys: { p256dh: subscriber.p256dh, auth: subscriber.auth } }, JSON.stringify({ title, body: message, image: body?.image || undefined, url }));
      successCount++;
    } catch (error: any) {
      failureCount++;
      if (error?.statusCode === 404 || error?.statusCode === 410) await prisma.pushSubscriber.deleteMany({ where: { id: subscriber.id } });
    }
  }));

  const campaign = await prisma.pushCampaign.create({
    data: { storeId: authResult.storeId, title, body: message, image: body?.image ? String(body.image) : null, link: url, targetCount: subscribers.length, successCount, failureCount },
    select: { id: true, title: true, body: true, image: true, link: true, targetCount: true, successCount: true, failureCount: true, createdAt: true },
  });
  return mobileOk({ campaign }, 201);
}
