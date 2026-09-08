'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { PermissionsGrid } from './PermissionsGrid';
import { createStaffRole, updateStaffRole } from '../actions/role-actions';

export function RoleModal({ role, onClose }: { role?: any, onClose: () => void }) {
  const router = useRouter();
  const isEdit = !!role;
  const [loading, setLoading] = useState(false);
  
  const [permissions, setPermissions] = useState<any>(() => {
    if (role?.permissions) {
      try {
        return typeof role.permissions === 'string' ? JSON.parse(role.permissions) : role.permissions;
      } catch (e) {
        return {};
      }
    }
    return {};
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append('permissions', JSON.stringify(permissions));
    if (isEdit) formData.append('id', role.id);
    
    try {
      const res = await (isEdit ? updateStaffRole(formData) : createStaffRole(formData));
      if (res.error) throw new Error(res.error);
      
      toast.success(isEdit ? 'تم تحديث الدور' : 'تم إنشاء الدور');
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
      <div className="bg-white rounded-[28px] w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-surface-100 shrink-0">
          <h2 className="text-xl font-bold">{isEdit ? 'تعديل دور' : 'إضافة دور جديد'}</h2>
        </div>
        
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium mb-1.5">اسم الدور</label>
            <input 
              name="name" 
              required 
              defaultValue={role?.name}
              placeholder="مثال: مدير المتجر، كاشير..."
              className="w-full max-w-md px-4 py-3 rounded-[24px] border border-surface-200 outline-none focus:border-primary-500" 
            />
          </div>
          
          <div className="border-t border-surface-100 pt-6">
            <h3 className="text-lg font-bold mb-4">الصلاحيات</h3>
            <PermissionsGrid 
              defaultPermissions={permissions} 
              onChange={setPermissions} 
            />
          </div>
          
          <div className="flex gap-3 pt-6 sticky bottom-0 bg-white pb-2">
            <button 
              type="submit" 
              disabled={loading}
              className="flex-1 max-w-[200px] bg-primary-600 text-white rounded-[24px] py-3 font-medium hover:bg-primary-700"
            >
              {loading ? 'جاري الحفظ...' : 'حفظ الدور'}
            </button>
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 max-w-[200px] bg-surface-100 text-surface-700 rounded-[24px] py-3 font-medium hover:bg-surface-200"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
