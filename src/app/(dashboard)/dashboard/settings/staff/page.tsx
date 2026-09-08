import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { StaffClient } from './components/StaffClient';

export const metadata = { title: 'الفريق والصلاحيات | لوحة التحكم' };

export default async function StaffPage() {
  const session = await auth();
  if (!session?.user?.storeId) return null;

  const [staffAccounts, staffRoles, store] = await Promise.all([
    prisma.staffAccount.findMany({
      where: { storeId: session.user.storeId },
      include: { role: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.staffRole.findMany({
      where: { storeId: session.user.storeId },
      include: { _count: { select: { staffAccounts: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.store.findUnique({
      where: { id: session.user.storeId },
      select: { subdomain: true, domains: { select: { name: true } } },
    }),
  ]);

  const customDomain = store?.domains?.[0]?.name;

  return (
    <StaffClient
      staffAccounts={JSON.parse(JSON.stringify(staffAccounts))}
      staffRoles={JSON.parse(JSON.stringify(staffRoles))}
      storeSubdomain={store?.subdomain || ''}
      customDomain={customDomain || null}
    />
  );
}
