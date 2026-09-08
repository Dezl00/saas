'use client';

import { Shield, Edit, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import toast from 'react-hot-toast';
import { deleteStaffRole } from '../actions/role-actions';

export function RolesList({ roles, onEdit }: { roles: any[], onEdit: (role: any) => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = (id: string, staffCount: number) => {
    if (staffCount > 0) {
      alert('لا يمكن حذف دور مرتبط بحسابات موظفين. يرجى نقل الموظفين إلى دور آخر أولاً.');
      return;
    }
    if (!confirm('هل أنت متأكد من حذف هذا الدور؟')) return;
    
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append('id', id);
        const res = await deleteStaffRole(formData);
        if (res.error) throw new Error(res.error);
        toast.success('تم الحذف بنجاح');
        router.refresh();
      } catch (error: any) {
        toast.error(error.message || 'حدث خطأ');
      }
    });
  };

  if (roles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-[24px] border-2 border-surface-100">
        <Shield className="w-12 h-12 text-surface-400 mb-4" />
        <h3 className="text-lg font-bold text-surface-900">أنشئ أول دور للموظفين</h3>
        <p className="text-surface-500 mt-2">حدد الصلاحيات والأدوار لفريق عملك</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {roles.map((role) => {
        let permissionsObj = {};
        try {
          permissionsObj = JSON.parse(role.permissions || '{}');
        } catch(e) {}
        
        const enabledModules = Object.keys(permissionsObj).length;

        return (
          <div key={role.id} className="bg-white rounded-[24px] border-2 border-surface-100 p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-100 flex items-center justify-center text-surface-600">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-surface-900">{role.name}</h4>
                  <p className="text-sm text-surface-500">{enabledModules} أقسام مفعّلة</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2 mt-2">
              <span className="px-3 py-1 rounded-full bg-surface-100 text-surface-700 text-sm font-medium">
                {role._count?.staffAccounts || 0} موظف
              </span>
            </div>

            <div className="flex items-center justify-end mt-auto pt-4 border-t border-surface-100">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onEdit(role)}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-surface-600 hover:bg-surface-100 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(role.id, role._count?.staffAccounts || 0)}
                  disabled={isPending}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
