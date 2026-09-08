'use client';

import { UserPlus, User, Edit, Trash2, Shield } from 'lucide-react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { toggleStaffAccount, deleteStaffAccount } from '../actions/staff-actions';

export function StaffAccountsList({ accounts, onEdit }: { accounts: any[], onEdit: (acc: any) => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleToggle = (id: string, currentStatus: string) => {
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append('id', id);
        const res = await toggleStaffAccount(formData);
        if (res.error) throw new Error(res.error);
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || 'حدث خطأ');
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الحساب؟')) return;
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append('id', id);
        const res = await deleteStaffAccount(formData);
        if (res.error) throw new Error(res.error);
        toast.success('تم الحذف بنجاح');
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || 'حدث خطأ');
      }
    });
  };

  if (accounts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-[24px] border-2 border-surface-100">
        <UserPlus className="w-12 h-12 text-surface-400 mb-4" />
        <h3 className="text-lg font-bold text-surface-900">أضف أول حساب موظف</h3>
        <p className="text-surface-500 mt-2">قم بإنشاء حسابات لفريق عملك ومنحهم صلاحيات مخصصة</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {accounts.map((account) => (
        <div key={account.id} className="bg-white rounded-[24px] border-2 border-surface-100 p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-100 flex items-center justify-center text-surface-600">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-surface-900">{account.name}</h4>
                <p className="text-sm text-surface-500" dir="ltr">{account.username}</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-sm font-medium">
              <Shield className="w-4 h-4" />
              <span>{account.role?.name || 'بدون دور'}</span>
            </div>
          </div>

          <div className="flex items-center justify-between mt-auto pt-4 border-t border-surface-100">
            <button
              onClick={() => handleToggle(account.id, account.isActive)}
              disabled={isPending}
              className={`text-sm font-medium ${
                account.isActive ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {account.isActive ? 'نشط' : 'غير نشط'}
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onEdit(account)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-surface-600 hover:bg-surface-100 transition-colors"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(account.id)}
                disabled={isPending}
                className="w-10 h-10 rounded-full flex items-center justify-center text-red-600 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
