import React from 'react';
import { UserSession } from '../../../types';
import {
  isDpcScopedRole,
  isDpdScopedRole,
  isDprtScopedRole,
} from '../../../utils/permissionUtils';
import { REQUIRED_POSITIONS } from '../../../utils/structureReadinessUtils';
import {
  Activity,
  Building,
  Building2,
  History,
  Home,
  KeyRound,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  Smartphone,
  UserPlus,
  Users,
  Vote,
  Wallet,
} from 'lucide-react';
import { SidebarAccordionGroup } from './SidebarAccordionGroup';
import { SidebarNavItem } from './SidebarNavItem';
import { getSidebarPermissions, MainNavTab, SidebarGroupKey } from './sidebarConfig';

interface SidebarMenuGroupsProps {
  activeTab: MainNavTab;
  session?: UserSession;
  perms: ReturnType<typeof getSidebarPermissions>;
  openGroups: Record<SidebarGroupKey, boolean>;
  toggleGroup: (key: SidebarGroupKey) => void;
  isCollapsed: boolean;
  totalMembersCount: number;
  auditLogsCount: number;
  pendingDeletionCount: number;
  unreadChatCount: number;
  onNavClick: (tab: MainNavTab) => void;
  onCloseMobile: () => void;
  onOpenAuditModal: () => void;
  onOpenDeletionApproval: () => void;
  onOpenUserManagement?: () => void;
  onOpenSuperAdminInbox?: () => void;
  onOpenPengurusChat?: () => void;
  onOpenInstallPwa?: () => void;
  onLogout: () => void;
}

const pillBadge = (
  isActive: boolean,
  text: string,
  extraLightClass = 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
) => (
  <span
    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
      isActive ? 'bg-white/20 text-white' : extraLightClass
    }`}
  >
    {text}
  </span>
);

export const SidebarMenuGroups: React.FC<SidebarMenuGroupsProps> = ({
  activeTab,
  session,
  perms,
  openGroups,
  toggleGroup,
  isCollapsed,
  totalMembersCount,
  auditLogsCount,
  pendingDeletionCount,
  unreadChatCount,
  onNavClick,
  onCloseMobile,
  onOpenAuditModal,
  onOpenDeletionApproval,
  onOpenUserManagement,
  onOpenSuperAdminInbox,
  onOpenPengurusChat,
  onOpenInstallPwa,
  onLogout,
}) => {
  const isSuper = session?.role === 'SUPER_ADMIN';
  const chatHandler = isSuper ? onOpenSuperAdminInbox : onOpenPengurusChat;

  return (
    <>
      {!perms.isOperationalOnlyRole && perms.hasStructureMenu && (
        <SidebarAccordionGroup
          label="Struktur Pengurus"
          isOpen={openGroups.struktur}
          onToggle={() => toggleGroup('struktur')}
          isCollapsed={isCollapsed}
        >
          {perms.canAccessDpw && (
            <SidebarNavItem
              icon={<Building2 className="w-4 h-4" />}
              label="Pengurus DPW"
              subtitle="Tingkat Provinsi Sulut"
              title="Pengurus DPW (Tingkat Provinsi Sulut)"
              isActive={activeTab === 'dpw'}
              isCollapsed={isCollapsed}
              badge={pillBadge(activeTab === 'dpw', '70 Kuota')}
              onClick={() => onNavClick('dpw')}
            />
          )}
          {perms.canAccessDpd && (
            <SidebarNavItem
              icon={<Building className="w-4 h-4" />}
              label="Pengurus DPD"
              subtitle={isDpdScopedRole(session?.role) ? session?.dpdAccess : '15 Kab / Kota'}
              title="Pengurus DPD (15 Kab/Kota)"
              isActive={activeTab === 'dpd'}
              isCollapsed={isCollapsed}
              badge={pillBadge(activeTab === 'dpd', '44 / DPD')}
              onClick={() => onNavClick('dpd')}
            />
          )}
          {perms.canAccessDpc && (
            <SidebarNavItem
              icon={<MapPin className="w-4 h-4" />}
              label="Pengurus DPC"
              subtitle={isDpcScopedRole(session?.role) ? `Kec. ${session?.dpcAccess}` : 'Tingkat Kecamatan'}
              title="Pengurus DPC (Tingkat Kecamatan)"
              isActive={activeTab === 'dpc'}
              isCollapsed={isCollapsed}
              badge={pillBadge(activeTab === 'dpc', '25 / DPC')}
              onClick={() => onNavClick('dpc')}
            />
          )}
          {perms.canAccessDprt && (
            <SidebarNavItem
              icon={<Home className="w-4 h-4" />}
              label="Pengurus DPRt"
              subtitle={isDprtScopedRole(session?.role) ? `Desa ${session?.dprtAccess}` : 'Ranting Desa / Kelurahan'}
              title="Pengurus DPRt (Ranting Desa / Kelurahan)"
              isActive={activeTab === 'dprt'}
              isCollapsed={isCollapsed}
              badge={pillBadge(activeTab === 'dprt', `${REQUIRED_POSITIONS.DPRt} / Ranting`)}
              onClick={() => onNavClick('dprt')}
            />
          )}
        </SidebarAccordionGroup>
      )}

      {session?.role !== 'ANGGOTA' && !perms.isOperationalOnlyRole && (
        <SidebarAccordionGroup
          label="Pendaftaran & Data"
          isOpen={openGroups.pendaftaran}
          onToggle={() => toggleGroup('pendaftaran')}
          isCollapsed={isCollapsed}
          collapsedBadge={
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
              {totalMembersCount}
            </span>
          }
        >
          <SidebarNavItem
            icon={<UserPlus className="w-4 h-4 text-emerald-500" />}
            label="Pendaftaran Anggota"
            subtitle="e-KTA Resmi DPP & Database"
            title="Pendaftaran Anggota Baru & Penerbitan e-KTA Resmi DPP"
            isActive={activeTab === 'ekta_dpp'}
            isCollapsed={isCollapsed}
            badge={
              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${activeTab === 'ekta_dpp' ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'}`}>
                e-KTA
              </span>
            }
            onClick={() => onNavClick('ekta_dpp')}
          />
          <SidebarNavItem
            icon={<Users className="w-4 h-4" />}
            label={perms.membersNavTitle}
            subtitle={perms.membersNavSubtitle}
            isActive={activeTab === 'members'}
            isCollapsed={isCollapsed}
            badge={pillBadge(activeTab === 'members', String(totalMembersCount), 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono')}
            onClick={() => onNavClick('members')}
          />
        </SidebarAccordionGroup>
      )}

      {session?.role !== 'ANGGOTA' && perms.hasOperationalTools && (
        <SidebarAccordionGroup
          label="Alat Operasional"
          isOpen={openGroups.operasional}
          onToggle={() => toggleGroup('operasional')}
          isCollapsed={isCollapsed}
          collapsedBadge={
            pendingDeletionCount > 0 ? (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 dark:bg-blue-600 text-white font-mono">
                {pendingDeletionCount}
              </span>
            ) : undefined
          }
        >
          {perms.showFinance && (
            <SidebarNavItem
              icon={<Wallet className="w-4 h-4" />}
              label="Keuangan DPW"
              subtitle="Fraksi, DPP & Kas Kantor"
              isActive={activeTab === 'finance'}
              isCollapsed={isCollapsed}
              badge={<span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${activeTab === 'finance' ? 'bg-white/20 text-white' : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30'}`}>KAS</span>}
              onClick={() => onNavClick('finance')}
            />
          )}
          {perms.showInventory && (
            <SidebarNavItem
              icon={<Package className="w-4 h-4" />}
              label="Inventaris Kantor"
              subtitle="Aset Gedung 5 Lantai"
              isActive={activeTab === 'inventory'}
              isCollapsed={isCollapsed}
              badge={<span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${activeTab === 'inventory' ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>5 LT</span>}
              onClick={() => onNavClick('inventory')}
            />
          )}
          {perms.showKsn && (
            <SidebarNavItem
              icon={<Vote className="w-4 h-4" />}
              label="Komisi Saksi (KSN)"
              subtitle="TPS, Surat Suara & Tracking"
              title="Komisi Saksi NasDem: TPS, Surat Suara & Real Count"
              isActive={activeTab === 'ksn'}
              isCollapsed={isCollapsed}
              badge={<span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${activeTab === 'ksn' ? 'bg-white/20 text-white' : 'bg-blue-100/80 dark:bg-blue-950/80 text-[#1A3282] dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/50'}`}>KSN</span>}
              onClick={() => onNavClick('ksn')}
            />
          )}
          {perms.showAuditHistory && (
            <SidebarNavItem
              variant="subtle"
              icon={<History className="w-4 h-4" />}
              label="Riwayat Audit"
              isCollapsed={isCollapsed}
              badge={<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono">{auditLogsCount}</span>}
              onClick={() => {
                onOpenAuditModal();
                onCloseMobile();
              }}
            />
          )}
          {perms.showDeletionQueue && (
            <SidebarNavItem
              variant="subtle"
              icon={<ShieldCheck className="w-4 h-4" />}
              label={perms.isDeletionApprover ? 'Persetujuan Hapus' : 'Status Pengajuan Hapus'}
              isCollapsed={isCollapsed}
              badge={pendingDeletionCount > 0 ? <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 dark:bg-blue-600 text-white">{pendingDeletionCount}</span> : undefined}
              onClick={() => {
                onOpenDeletionApproval();
                onCloseMobile();
              }}
            />
          )}
          {perms.showAdminPanel && (
            <SidebarNavItem
              icon={<Activity className="w-4 h-4" />}
              label="Panel Admin"
              subtitle="Data Real-Time"
              title="Panel Admin: Angka Data Real-Time Seluruh Sistem"
              isActive={activeTab === 'admin_panel'}
              isCollapsed={isCollapsed}
              extraTopMargin
              badge={
                <span className={`inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase ${activeTab === 'admin_panel' ? 'bg-white/20 text-white' : 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/50'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${activeTab === 'admin_panel' ? 'bg-[#FFDD00]' : 'bg-emerald-500 animate-pulse'}`} />
                  LIVE
                </span>
              }
              onClick={() => onNavClick('admin_panel')}
            />
          )}
          {perms.showUserMgmt && (
            <SidebarNavItem
              icon={<KeyRound className="w-4 h-4" />}
              label="Manajemen Akun"
              subtitle="Kelola Akses Admin"
              title="Manajemen Akun & Hak Akses Pengguna"
              isActive={activeTab === 'users'}
              isCollapsed={isCollapsed}
              extraTopMargin
              badge={
                <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase ${activeTab === 'users' ? 'bg-white/20 text-white' : 'bg-blue-100/80 dark:bg-blue-950/80 text-[#1A3282] dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/50'}`}>
                  SUPER
                </span>
              }
              onClick={() => {
                onNavClick('users');
                if (onOpenUserManagement) onOpenUserManagement();
              }}
            />
          )}
        </SidebarAccordionGroup>
      )}

      <SidebarAccordionGroup
        label="Bantuan & Pengaduan"
        isOpen={openGroups.bantuan}
        onToggle={() => toggleGroup('bantuan')}
        isCollapsed={isCollapsed}
        collapsedBadge={
          unreadChatCount > 0 ? (
            <span className="w-5 h-5 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center animate-pulse shadow-2xs">
              {unreadChatCount}
            </span>
          ) : undefined
        }
      >
        {chatHandler && (
          <SidebarNavItem
            variant="customIcon"
            customIconBoxClass="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-[#9E6706] dark:text-amber-400 flex items-center justify-center font-bold border border-amber-200/70 dark:border-amber-900/50 shadow-2xs shrink-0 group-hover:scale-105 transition-transform"
            icon={<MessageSquare className="w-4 h-4" />}
            label={isSuper ? 'Pesan Pengurus' : 'Chat Admin DPW'}
            subtitle={isSuper ? 'Pusat Laporan & Keluhan' : 'Bantuan & Lapor Kendala'}
            badge={
              unreadChatCount > 0 ? (
                <span className="w-5 h-5 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center animate-bounce shadow-2xs">
                  {unreadChatCount}
                </span>
              ) : (
                <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-950/80 text-[#9E6706] dark:text-amber-300 font-bold border border-amber-200/60 dark:border-amber-900/50 uppercase">
                  {isSuper ? 'HELPDESK' : 'CHAT'}
                </span>
              )
            }
            labelClassName="font-bold text-slate-900 dark:text-slate-100"
            title={isSuper ? 'Pusat Pesan & Laporan Pengurus (Helpdesk)' : 'Hubungi & Laporkan Masalah ke Admin DPW'}
            isCollapsed={isCollapsed}
            onClick={() => {
              chatHandler();
              onCloseMobile();
            }}
          />
        )}
        {onOpenInstallPwa && (
          <SidebarNavItem
            variant="customIcon"
            customIconBoxClass="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1A3282] dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/60 dark:border-blue-900/50 shadow-2xs group-hover:scale-105 transition-transform"
            icon={<Smartphone className="w-4 h-4" />}
            label="Pasang Aplikasi"
            subtitle="Shortcut HP & Desktop"
            labelClassName="font-bold text-slate-900 dark:text-slate-100"
            title="Pasang Shortcut Aplikasi NasDem Sulut di HP atau Laptop"
            isCollapsed={isCollapsed}
            badge={<span className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200/80 dark:border-slate-700 uppercase">PWA</span>}
            onClick={() => {
              onOpenInstallPwa();
              onCloseMobile();
            }}
          />
        )}
      </SidebarAccordionGroup>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <SidebarNavItem
          variant="customIcon"
          customIconBoxClass="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 flex items-center justify-center shrink-0 transition-colors"
          icon={<LogOut className="w-4 h-4" />}
          label="Keluar / Logout"
          subtitle="Kembali ke halaman login"
          title="Keluar dari sesi dan kembali ke halaman login"
          isCollapsed={isCollapsed}
          onClick={() => {
            onLogout();
            onCloseMobile();
          }}
        />
      </div>
    </>
  );
};
