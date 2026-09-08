'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission } from '@/lib/permissions';

export async function getStaffRoles() {
  const session = await auth();
  if (!session?.user?.storeId) {
    return { error: 'Unauthorized' };
  }

  try {
    const roles = await prisma.staffRole.findMany({
      where: { storeId: session.user.storeId },
      include: {
        _count: {
          select: { staffAccounts: true }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    return { success: 'Roles fetched', data: roles };
  } catch (error) {
    return { error: 'Failed to fetch roles' };
  }
}

export async function createStaffRole(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) return { error: 'Unauthorized' };
  
  if (!hasPermission(session, 'staff', 'create')) {
    return { error: 'Forbidden' };
  }

  const name = formData.get('name') as string;
  const permissionsStr = formData.get('permissions') as string;

  if (!name || !permissionsStr) {
    return { error: 'Missing required fields' };
  }

  try {
    const permissions = JSON.parse(permissionsStr);

    await prisma.staffRole.create({
      data: {
        storeId: session.user.storeId,
        name,
        permissions,
      }
    });

    revalidatePath('/dashboard/settings/staff');
    return { success: 'Role created successfully' };
  } catch (error) {
    return { error: 'Failed to create role' };
  }
}

export async function updateStaffRole(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) return { error: 'Unauthorized' };

  if (!hasPermission(session, 'staff', 'update')) {
    return { error: 'Forbidden' };
  }

  const id = formData.get('id') as string;
  const name = formData.get('name') as string;
  const permissionsStr = formData.get('permissions') as string;

  if (!id || !name || !permissionsStr) {
    return { error: 'Missing required fields' };
  }

  try {
    const existing = await prisma.staffRole.findFirst({
      where: { id, storeId: session.user.storeId },
    });
    if (!existing) return { error: 'Role not found' };

    const permissions = JSON.parse(permissionsStr);

    await prisma.staffRole.update({
      where: { id },
      data: {
        name,
        permissions,
      },
    });

    revalidatePath('/dashboard/settings/staff');
    return { success: 'Role updated successfully' };
  } catch (error) {
    return { error: 'Failed to update role' };
  }
}

export async function deleteStaffRole(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) return { error: 'Unauthorized' };

  if (!hasPermission(session, 'staff', 'delete')) {
    return { error: 'Forbidden' };
  }

  const id = formData.get('id') as string;
  if (!id) return { error: 'ID is required' };

  try {
    const existing = await prisma.staffRole.findFirst({
      where: { id, storeId: session.user.storeId },
      include: {
        _count: {
          select: { staffAccounts: true }
        }
      }
    });
    
    if (!existing) return { error: 'Role not found' };

    if (existing._count.staffAccounts > 0) {
      return { error: 'Cannot delete role with assigned staff members' };
    }

    await prisma.staffRole.delete({
      where: { id },
    });

    revalidatePath('/dashboard/settings/staff');
    return { success: 'Role deleted successfully' };
  } catch (error) {
    return { error: 'Failed to delete role' };
  }
}
