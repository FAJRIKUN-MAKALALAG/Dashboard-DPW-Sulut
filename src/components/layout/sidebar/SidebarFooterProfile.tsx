import React from 'react';
import { UserSession } from '../../../types';

interface SidebarFooterProfileProps {
  session?: UserSession;
  isCollapsed: boolean;
  onOpenRoleModal: () => void;
  onCloseMobile: () => void;
}

export const SidebarFooterProfile: React.FC<SidebarFooterProfileProps> = ({
  session,
  isCollapsed,
  onOpenRoleModal,
  onCloseMobile,
}) => {
  const textHiddenIfCollapsed = isCollapsed ? 'lg:hidden' : '';

  return (
    <div className="p-2.5 pb-safe-footer shrink-0 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60">
      <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className={`flex items-center ${isCollapsed ? 'lg:justify-center' : 'justify-between'} gap-2`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#1A3282] dark:bg-[#21409A] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs ring-2 ring-[#FDB813]/50">
              {session?.adminName?.charAt(0) || 'A'}
            </div>
            <div className={`min-w-0 ${textHiddenIfCollapsed}`}>
              <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                {session?.adminName || 'Admin'}
              </span>
              <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {session?.jabatan || session?.role}
              </span>
            </div>
          </div>

          {session?.role === 'SUPER_ADMIN' && (
            <button
              type="button"
              onClick={() => {
                onOpenRoleModal();
                onCloseMobile();
              }}
              className={`px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0 ${textHiddenIfCollapsed}`}
              title="Simulasi Peran / Switch Role (Super Admin)"
            >
              Peran
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
