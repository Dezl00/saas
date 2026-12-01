import { prisma } from "@/lib/prisma";
import { mobileOk, requireMobileAdmin } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const authResult = requireMobileAdmin(request);
  if ("response" in authResult) return authResult.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return mobileOk({ stores: [], users: [] });
  }

  const [stores, users] = await Promise.all([
    prisma.store.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { subdomain: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 8,
      select: { id: true, name: true, subdomain: true, status: true },
    }),
    prisma.user.findMany({
      where: {
        role: "OWNER",
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 8,
      select: { id: true, name: true, email: true, status: true },
    }),
  ]);

  return mobileOk({ stores, users });
}
