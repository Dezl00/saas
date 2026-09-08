'use client';

import { useState, useCallback } from 'react';
import { PERMISSION_MODULES, getDefaultPermissions, type Permissions, type PermissionModule, type PermissionAction } from '@/lib/permissions';

interface PermissionsGridProps {
  defaultPermissions?: Partial<Permissions>;
  onChange: (permissions: Permissions) => void;
}

export function PermissionsGrid({ defaultPermissions, onChange }: PermissionsGridProps) {
  const [permissions, setPermissions] = useState<Permissions>(() => {
    const defaults = getDefaultPermissions();
    if (defaultPermissions) {
      for (const key of Object.keys(defaultPermissions) as PermissionModule[]) {
        if (defaultPermissions[key]) {
          defaults[key] = { ...defaults[key], ...defaultPermissions[key] };
        }
      }
    }
    return defaults;
  });

  const updatePermissions = useCallback((newPerms: Permissions) => {
    setPermissions(newPerms);
    onChange(newPerms);
  }, [onChange]);

  const toggleAction = (module: PermissionModule, action: PermissionAction) => {
    const newPerms = { ...permissions };
    newPerms[module] = { ...newPerms[module], [action]: !newPerms[module][action] };
    updatePermissions(newPerms);
  };

  const toggleModule = (module: PermissionModule) => {
    const newPerms = { ...permissions };
    const moduleConfig = PERMISSION_MODULES.find(m => m.key === module);
    if (!moduleConfig) return;

    const allEnabled = moduleConfig.actions.every(a => permissions[module][a.key]);
    const newValue = !allEnabled;

    newPerms[module] = { ...newPerms[module] };
    for (const action of moduleConfig.actions) {
      newPerms[module][action.key] = newValue;
    }
    updatePermissions(newPerms);
  };

  const toggleAll = () => {
    const allEnabled = PERMISSION_MODULES.every(mod =>
      mod.actions.every(a => permissions[mod.key][a.key])
    );
    const newValue = !allEnabled;

    const newPerms = { ...permissions };
    for (const mod of PERMISSION_MODULES) {
      newPerms[mod.key] = { ...newPerms[mod.key] };
      for (const action of mod.actions) {
        newPerms[mod.key][action.key] = newValue;
      }
    }
    updatePermissions(newPerms);
  };

  const allEnabled = PERMISSION_MODULES.every(mod =>
    mod.actions.every(a => permissions[mod.key][a.key])
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <button
          type="button"
          onClick={toggleAll}
          className="text-sm font-bold text-primary-600 hover:text-primary-700 bg-primary-50 px-5 py-2 rounded-full transition-colors"
        >
          {allEnabled ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PERMISSION_MODULES.map((mod) => {
          const modPerms = permissions[mod.key];
          const allModuleEnabled = mod.actions.every(a => modPerms[a.key]);

          return (
            <div
              key={mod.key}
              className="border-2 border-surface-100 rounded-[24px] p-5 flex flex-col gap-4 bg-white"
            >
              <div className="flex items-center justify-between border-b border-surface-100 pb-3">
                <div>
                  <span className="font-bold text-surface-900">{mod.label}</span>
                  <p className="text-xs text-surface-500 mt-0.5">{mod.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleModule(mod.key)}
                  className="text-xs font-bold text-primary-600 bg-primary-50 px-3 py-1.5 rounded-full hover:bg-primary-100 transition-colors whitespace-nowrap"
                >
                  {allModuleEnabled ? 'إلغاء الكل' : 'تحديد الكل'}
                </button>
              </div>

              <div className="flex flex-wrap gap-4">
                {mod.actions.map((action) => (
                  <label key={action.key} className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={!!modPerms[action.key]}
                      onChange={() => toggleAction(mod.key, action.key)}
                      className="w-5 h-5 rounded-md border-surface-300 text-primary-600 focus:ring-primary-500 accent-primary-600"
                    />
                    <span className="text-sm font-medium text-surface-700 select-none">{action.label}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
