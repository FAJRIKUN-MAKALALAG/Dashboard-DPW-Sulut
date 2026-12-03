import React, { useEffect, useState } from 'react';
import { UserSession } from '../../types';
import nasdemLogo from '../../assets/logo/logo_nasdem.png';
import {
  BarChart3,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  X,
} from 'lucide-react';
import { SidebarNavItem } from './sidebar/SidebarNavItem';
import { SidebarFooterProfile } from './sidebar/SidebarFooterProfile';
import { SidebarMenuGroups } from './sidebar/SidebarMenuGroups';
import {
  getSidebarPermissions,
  MainNavTab,
  SidebarGroupKey,
} from './sidebar/sidebarConfig';

export type { MainNavTab };

interface AppSidebarProps {
  activeTab: MainNavTab;
  setActiveTab: (tab: MainNavTab) => void;
  session?: UserSession;
  totalMembersCount: number;
  auditLogsCount: number;
  pendingDeletionCount: number;
  isCloudConnected: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenPrintReport: () => void;
  onOpenRoleModal: () => void;
  onOpenAuditModal: () => void;
  onOpenDeletionApproval: () => void;
  onOpenUserManagement?: () => void;
  onOpenReferralHub?: () => void;
  onOpenInstallPwa?: () => void;
  onOpenSuperAdminInbox?: () => void;
  onOpenPengurusChat?: () => void;
  unreadChatCount?: number;
  onLogout: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  activeTab,
  setActiveTab,
  session,
  totalMembersCount,
  auditLogsCount,
  pendingDeletionCount,
  onOpenRoleModal,
  onOpenAuditModal,
  onOpenDeletionApproval,
  onOpenUserManagement,
  onOpenInstallPwa,
  onOpenSuperAdminInbox,
  onOpenPengurusChat,
  unreadChatCount = 0,
  onLogout,
  isMobileOpen,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const perms = getSidebarPermissions(session);

  const handleNavClick = (tab: MainNavTab) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  const [openGroups, setOpenGroups] = useState<Record<SidebarGroupKey, boolean>>(() => {
    const defaults: Record<SidebarGroupKey, boolean> = {
      struktur: false,
      pendaftaran: true,
      operasional: perms.isOperationalOnlyRole,
      bantuan: false,
    };
    try {
      const saved = localStorage.getItem('nasdem_sidebar_groups_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          struktur: typeof parsed.struktur === 'boolean' ? parsed.struktur : defaults.struktur,
          pendaftaran: typeof parsed.pendaftaran === 'boolean' ? parsed.pendaftaran : defaults.pendaftaran,
          operasional: perms.isOperationalOnlyRole
            ? true
            : typeof parsed.operasional === 'boolean'
            ? parsed.operasional
            : defaults.operasional,
          bantuan: typeof parsed.bantuan === 'boolean' ? parsed.bantuan : defaults.bantuan,
        };
      }
    } catch {
      /* abaikan */
    }
    return defaults;
  });

  useEffect(() => {
    try {
      localStorage.setItem('nasdem_sidebar_groups_v1', JSON.stringify(openGroups));
    } catch {
      /* abaikan */
    }
  }, [openGroups]);

  useEffect(() => {
    setOpenGroups((prev) => {
      if (['dpw', 'dpd', 'dpc', 'dprt'].includes(activeTab)) {
        return prev.struktur ? prev : { ...prev, struktur: true };
      }
      if (['ekta_dpp', 'members'].includes(activeTab)) {
        return prev.pendaftaran ? prev : { ...prev, pendaftaran: true };
      }
      if (['admin_panel', 'users', 'inventory', 'finance'].includes(activeTab)) {
        return prev.operasional ? prev : { ...prev, operasional: true };
      }
      return prev;
    });
  }, [activeTab]);

  const toggleGroup = (key: SidebarGroupKey) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const textHiddenIfCollapsed = isCollapsed ? 'lg:hidden' : '';

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 h-dvh pt-safe-ios pl-safe w-72 ${
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        } bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-all duration-200 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="shrink-0">
          <div className={`p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center ${isCollapsed ? 'lg:justify-center' : 'justify-between'}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#1A3282] p-1.5 flex items-center justify-center shadow-xs shrink-0 border border-[#FDB813]/40">
                <img src={nasdemLogo} alt="Partai NasDem" className="w-full h-full object-contain filter drop-shadow-sm" />
              </div>
              <div className={`leading-tight truncate ${textHiddenIfCollapsed}`}>
                <span className="font-extrabold text-xs tracking-tight text-slate-900 dark:text-white block truncate">PARTAI NASDEM</span>
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block tracking-wider truncate">DPW SULAWESI UTARA</span>
              </div>
            </div>

            {onToggleCollapse && !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Perkecil Sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup Navigasi Menu"
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isCollapsed && onToggleCollapse && (
            <div className="hidden lg:flex justify-center py-2 border-b border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Perluas Sidebar"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3 space-y-3">
            {!perms.isOperationalOnlyRole && (
              <div>
                <span className={`px-3 text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase block mb-1.5 ${textHiddenIfCollapsed}`}>
                  {session?.role === 'ANGGOTA' ? 'Profil Keanggotaan' : 'Menu Utama'}
                </span>
                <div className="space-y-1">
                  {perms.hasDashboard && (
                    <SidebarNavItem
                      icon={<LayoutDashboard className="w-4 h-4" />}
                      label="Dashboard Utama"
                      subtitle={perms.dashboardSubtitle}
                      isActive={activeTab === 'dashboard'}
                      isCollapsed={isCollapsed}
                      onClick={() => handleNavClick('dashboard')}
                    />
                  )}
                  {perms.showAnalytics && (
                    <SidebarNavItem
                      icon={<BarChart3 className="w-4 h-4" />}
                      label="Visualisasi & Analitik"
                      subtitle="Monitoring 15 Kab/Kota"
                      isActive={activeTab === 'analytics'}
                      isCollapsed={isCollapsed}
                      badge={
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${activeTab === 'analytics' ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                          LIVE
                        </span>
                      }
                      onClick={() => handleNavClick('analytics')}
                    />
                  )}
                  <SidebarNavItem
                    icon={<UserCheck className="w-4 h-4" />}
                    label="Profil Saya"
                    subtitle={session?.role === 'ANGGOTA' ? 'Data Identitas & Profil' : 'Identitas, Sandi & Rekrutmen'}
                    isActive={activeTab === 'portal'}
                    isCollapsed={isCollapsed}
                    badge={
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${activeTab === 'portal' ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                        {session?.role === 'ANGGOTA' ? 'KADER' : 'AKUN'}
                      </span>
                    }
                    onClick={() => handleNavClick('portal')}
                  />
                </div>
              </div>
            )}

            <SidebarMenuGroups
              activeTab={activeTab}
              session={session}
              perms={perms}
              openGroups={openGroups}
              toggleGroup={toggleGroup}
              isCollapsed={isCollapsed}
              totalMembersCount={totalMembersCount}
              auditLogsCount={auditLogsCount}
              pendingDeletionCount={pendingDeletionCount}
              unreadChatCount={unreadChatCount}
              onNavClick={handleNavClick}
              onCloseMobile={onCloseMobile}
              onOpenAuditModal={onOpenAuditModal}
              onOpenDeletionApproval={onOpenDeletionApproval}
              onOpenUserManagement={onOpenUserManagement}
              onOpenSuperAdminInbox={onOpenSuperAdminInbox}
              onOpenPengurusChat={onOpenPengurusChat}
              onOpenInstallPwa={onOpenInstallPwa}
              onLogout={onLogout}
            />
          </div>

        <SidebarFooterProfile
          session={session}
          isCollapsed={isCollapsed}
          onOpenRoleModal={onOpenRoleModal}
          onCloseMobile={onCloseMobile}
        />
      </aside>
    </>
  );
};
