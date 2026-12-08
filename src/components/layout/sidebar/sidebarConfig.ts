import { UserSession } from '../../../types';
import {
  canAccessAnalytics,
  canAccessDashboard,
  canAccessFinance,
  canAccessInventory,
  canAccessKsn,
  canAccessStructureTab,
  canApproveDeletionRequest,
  canManageUsers,
  canViewDeletionQueue,
  isDpcScopedRole,
  isDpdScopedRole,
  isDprtScopedRole,
  isGlobalTerritoryRole,
} from '../../../utils/permissionUtils';

export type MainNavTab =
  | 'dashboard'
  | 'analytics'
  | 'portal'
  | 'ekta_dpp'
  | 'dpw'
  | 'dpd'
  | 'dpc'
  | 'dprt'
  | 'members'
  | 'inventory'
  | 'finance'
  | 'ksn'
  | 'users'
  | 'admin_panel';

export type SidebarGroupKey = 'struktur' | 'pendaftaran' | 'operasional' | 'bantuan';

export function getSidebarPermissions(session?: UserSession) {
  const hasDashboard = canAccessDashboard(session);
  const showAnalytics = canAccessAnalytics(session);
  const showUserMgmt = canManageUsers(session);
  const showAdminPanel = session?.role === 'SUPER_ADMIN';

  const canAccessDpw = canAccessStructureTab('dpw', session);
  const canAccessDpd = canAccessStructureTab('dpd', session);
  const canAccessDpc = canAccessStructureTab('dpc', session);
  const canAccessDprt = canAccessStructureTab('dprt', session);
  const showFinance = false && canAccessFinance(session);
  const showInventory = canAccessInventory(session);
  const showKsn = canAccessKsn(session);
  const isOperationalOnlyRole =
    session?.role === 'ADMIN_INVENTORY' ||
    session?.role === 'WAKIL_BENDAHARA' ||
    session?.role === 'KSN';
  const showAuditHistory = isGlobalTerritoryRole(session?.role) && session?.role !== 'PENGURUS_DPW';
  const showDeletionQueue = canViewDeletionQueue(session) && !isOperationalOnlyRole;
  const isDeletionApprover = canApproveDeletionRequest(session);
  const hasOperationalTools =
    showFinance || showInventory || showKsn || showAuditHistory || showDeletionQueue || showUserMgmt || showAdminPanel;
  const hasStructureMenu = canAccessDpw || canAccessDpd || canAccessDpc || canAccessDprt;

  let membersNavTitle = 'Database Kader';
  let membersNavSubtitle = 'Semua Anggota & e-KTA';
  if (isDprtScopedRole(session?.role)) {
    membersNavTitle = 'Pencarian Anggota DPRt';
    membersNavSubtitle = session?.dprtAccess && session.dprtAccess !== 'ALL'
      ? `Desa ${session.dprtAccess}`
      : 'Ranting Desa Saya';
  } else if (isDpcScopedRole(session?.role)) {
    membersNavTitle = 'Pencarian Anggota DPC';
    membersNavSubtitle = session?.dpcAccess && session.dpcAccess !== 'ALL'
      ? `Kec. ${session.dpcAccess}`
      : 'Tiap DPRt Kecamatan Saya';
  } else if (isDpdScopedRole(session?.role)) {
    membersNavTitle = 'Pencarian Anggota DPD';
    membersNavSubtitle = session?.dpdAccess && session.dpdAccess !== 'ALL'
      ? session.dpdAccess
      : 'Semua DPC & DPRt Daerah';
  } else if (isGlobalTerritoryRole(session?.role) && session?.role !== 'SUPER_ADMIN') {
    membersNavTitle = 'Pencarian Anggota Wilayah';
    membersNavSubtitle = 'Seluruh DPD, DPC & DPRt Sulut';
  }

  const dashboardSubtitle = isGlobalTerritoryRole(session?.role)
    ? 'Ringkasan Eksekutif'
    : isDpcScopedRole(session?.role)
    ? `Kec. ${session?.dpcAccess || ''}`
    : isDprtScopedRole(session?.role)
    ? `Mini Dashboard ${session?.dprtAccess || 'DPRt'}`
    : `Wilayah ${session?.dpdAccess || ''}`;

  return {
    hasDashboard,
    showAnalytics,
    showUserMgmt,
    showAdminPanel,
    canAccessDpw,
    canAccessDpd,
    canAccessDpc,
    canAccessDprt,
    showFinance,
    showInventory,
    showKsn,
    isOperationalOnlyRole,
    showAuditHistory,
    showDeletionQueue,
    isDeletionApprover,
    hasOperationalTools,
    hasStructureMenu,
    membersNavTitle,
    membersNavSubtitle,
    dashboardSubtitle,
  };
}
