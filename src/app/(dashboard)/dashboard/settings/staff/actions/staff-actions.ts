'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { hasPermission } from '@/lib/permissions';

export async function getStaffAccounts() {
  const session = await auth();
  if (!session?.user?.storeId) {
    return { error: 'Unauthorized' };
  }

  try {
    const staffAccounts = await prisma.staffAccount.findMany({
      where: { storeId: session.user.storeId },
      include: { role: true },
      orderBy: { createdAt: 'desc' },
    });
    return { success: 'Staff accounts fetched', data: staffAccounts };
  } catch (error) {
    return { error: 'Failed to fetch staff accounts' };
  }
}

export async function createStaffAccount(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) return { error: 'Unauthorized' };
  
  if (!hasPermission(session, 'staff', 'create')) {
    return { error: 'Forbidden' };
  }

  const name = formData.get('name') as string;
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;
  const roleId = formData.get('roleId') as string;

  if (!name || !username || !password || !roleId) {
    return { error: 'Missing required fields' };
  }

  try {
    const existing = await prisma.staffAccount.findFirst({
      where: { storeId: session.user.storeId, username },
    });
    if (existing) return { error: 'Username already exists' };

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.staffAccount.create({
      data: {
        storeId: session.user.storeId,
        name,
        username,
        password: hashedPassword,
        roleId,
        isActive: true,
      }
    });

    revalidatePath('/dashboard/settings/staff');
    return { success: 'Staff account created successfully' };
  } catch (error) {
    return { error: 'Failed to create staff account' };
  }
}

export async function updateStaffAccount(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) return { error: 'Unauthorized' };

  if (!hasPermission(session, 'staff', 'update')) {
    return { error: 'Forbidden' };
  }

  const id = formData.get('id') as string;
  const name = formData.get('name') as string;
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;
  const roleId = formData.get('roleId') as string;
  const isActiveValue = formData.get('isActive');
  const isActive = isActiveValue === 'true' || isActiveValue === 'on';

  if (!id || !name || !username || !roleId) {
    return { error: 'Missing required fields' };
  }

  try {
    const existing = await prisma.staffAccount.findFirst({
      where: { id, storeId: session.user.storeId },
    });
    if (!existing) return { error: 'Staff account not found' };

    const duplicateUser = await prisma.staffAccount.findFirst({
      where: { storeId: session.user.storeId, username, id: { not: id } },
    });
    if (duplicateUser) return { error: 'Username already exists' };

    const dataToUpdate: any = {
      name,
      username,
      roleId,
      isActive,
    };

    if (password && password.trim() !== '') {
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    await prisma.staffAccount.update({
      where: { id },
      data: dataToUpdate,
    });

    revalidatePath('/dashboard/settings/staff');
    return { success: 'Staff account updated successfully' };
  } catch (error) {
    return { error: 'Failed to update staff account' };
  }
}

export async function deleteStaffAccount(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) return { error: 'Unauthorized' };

  if (!hasPermission(session, 'staff', 'delete')) {
    return { error: 'Forbidden' };
  }

  const id = formData.get('id') as string;
  if (!id) return { error: 'ID is required' };

  try {
    const existing = await prisma.staffAccount.findFirst({
      where: { id, storeId: session.user.storeId },
    });
    if (!existing) return { error: 'Staff account not found' };

    await prisma.staffAccount.delete({
      where: { id },
    });

    revalidatePath('/dashboard/settings/staff');
    return { success: 'Staff account deleted successfully' };
  } catch (error) {
    return { error: 'Failed to delete staff account' };
  }
}

export async function toggleStaffAccount(formData: FormData) {
  const session = await auth();
  if (!session?.user?.storeId) return { error: 'Unauthorized' };

  if (!hasPermission(session, 'staff', 'update')) {
    return { error: 'Forbidden' };
  }

  const id = formData.get('id') as string;
  if (!id) return { error: 'ID is required' };

  try {
    const existing = await prisma.staffAccount.findFirst({
      where: { id, storeId: session.user.storeId },
    });
    if (!existing) return { error: 'Staff account not found' };

    await prisma.staffAccount.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    revalidatePath('/dashboard/settings/staff');
    return { success: 'Staff account status updated' };
  } catch (error) {
    return { error: 'Failed to toggle staff account status' };
  }
}
