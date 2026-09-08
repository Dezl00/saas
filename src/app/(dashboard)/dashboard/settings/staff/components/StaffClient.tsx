'use client';

import { useState } from 'react';
import { Users, Shield, Plus } from 'lucide-react';
import { StaffAccountsList } from './StaffAccountsList';
import { RolesList } from './RolesList';
import { StaffAccountModal } from './StaffAccountModal';
import { RoleModal } from './RoleModal';

interface StaffClientProps {
  staffAccounts: any[];
  staffRoles: any[];
  storeSubdomain: string;
  customDomain?: string | null;
}

export function StaffClient({ staffAccounts, staffRoles, storeSubdomain, customDomain }: StaffClientProps) {
  const [activeTab, setActiveTab] = useState<'accounts' | 'roles'>('accounts');
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<any>(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);

  const loginUrl = customDomain 
    ? `https://${customDomain}/staff-login`
    : `https://${storeSubdomain}.almenu.pro/staff-login`;

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex bg-surface-100 p-1 rounded-full w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('accounts')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'accounts'
                ? 'bg-primary-600 text-white'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <Users className="w-4 h-4" />
            الحسابات
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'roles'
                ? 'bg-primary-600 text-white'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <Shield className="w-4 h-4" />
            الأدوار والصلاحيات
          </button>
        </div>

        <button
          onClick={() => {
            if (activeTab === 'accounts') {
              setEditingAccount(null);
              setShowAccountModal(true);
            } else {
              setEditingRole(null);
              setShowRoleModal(true);
            }
          }}
          className="flex items-center gap-2 bg-primary-600 text-white px-6 py-2.5 rounded-[24px] font-medium hover:bg-primary-700 transition-colors w-full sm:w-auto justify-center"
        >
          <Plus className="w-5 h-5" />
          {activeTab === 'accounts' ? 'إضافة حساب' : 'إضافة دور'}
        </button>
      </div>

      {/* Content */}
      {activeTab === 'accounts' ? (
        <div className="space-y-6">
          <StaffAccountsList
            accounts={staffAccounts}
            onEdit={(account) => {
              setEditingAccount(account);
              setShowAccountModal(true);
            }}
          />
          <div className="bg-primary-50 text-primary-900 p-4 rounded-[24px] text-sm text-center border border-primary-100">
            رابط تسجيل الدخول للموظفين:{' '}
            <a href={loginUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline" dir="ltr">
              {loginUrl}
            </a>
          </div>
        </div>
      ) : (
        <RolesList
          roles={staffRoles}
          onEdit={(role) => {
            setEditingRole(role);
            setShowRoleModal(true);
          }}
        />
      )}

      {/* Modals */}
      {showAccountModal && (
        <StaffAccountModal
          account={editingAccount}
          roles={staffRoles}
          onClose={() => setShowAccountModal(false)}
        />
      )}
      
      {showRoleModal && (
        <RoleModal
          role={editingRole}
          onClose={() => setShowRoleModal(false)}
        />
      )}
    </div>
  );
}
