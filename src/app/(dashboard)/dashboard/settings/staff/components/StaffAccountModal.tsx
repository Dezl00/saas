'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { createStaffAccount, updateStaffAccount } from '../actions/staff-actions';

export function StaffAccountModal({ account, roles, onClose }: { account?: any, roles: any[], onClose: () => void }) {
  const router = useRouter();
  const isEdit = !!account;
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    if (isEdit) formData.append('id', account.id);
    
    try {
      const res = await (isEdit ? updateStaffAccount(formData) : createStaffAccount(formData));
      if (res.error) throw new Error(res.error);
      
      toast.success(isEdit ? 'تم تحديث الحساب' : 'تم إنشاء الحساب');
      router.refresh();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'حدث خطأ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[28px] w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-surface-100">
          <h2 className="text-xl font-bold">{isEdit ? 'تعديل حساب موظف' : 'إضافة حساب موظف'}</h2>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">الاسم</label>
            <input 
              name="name" 
              required 
              defaultValue={account?.name}
              className="w-full px-4 py-3 rounded-[24px] border border-surface-200 outline-none focus:border-primary-500" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">اسم المستخدم</label>
            <input 
              name="username" 
              required 
              dir="ltr"
              pattern="[a-zA-Z0-9_-]+"
              defaultValue={account?.username}
              className="w-full px-4 py-3 rounded-[24px] border border-surface-200 outline-none focus:border-primary-500 text-left" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">كلمة المرور</label>
            <input 
              type="password"
              name="password" 
              required={!isEdit} 
              placeholder={isEdit ? 'اتركه فارغاً للإبقاء على كلمة المرور الحالية' : ''}
              className="w-full px-4 py-3 rounded-[24px] border border-surface-200 outline-none focus:border-primary-500" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">الدور</label>
            <select 
              name="roleId" 
              required 
              defaultValue={account?.roleId}
              className="w-full px-4 py-3 rounded-[24px] border border-surface-200 outline-none focus:border-primary-500 bg-white"
            >
              <option value="">اختر دوراً</option>
              {roles.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          
          <div className="flex gap-3 pt-4">
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 bg-primary-600 text-white rounded-[24px] py-3 font-medium hover:bg-primary-700"
            >
              {loading ? 'جاري الحفظ...' : 'حفظ'}
            </button>
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 bg-surface-100 text-surface-700 rounded-[24px] py-3 font-medium hover:bg-surface-200"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
