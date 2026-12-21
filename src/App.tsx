import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Member, MemberStatus, UserSession, AuditLog, DeletionRequest } from './types';
import {
  loadMembers,
  saveMembers,
  loadAuditLogs,
  loadSession,
  saveSession,
  loadDeletionRequests,
} from './utils/storage';
import {
  isSupabaseConfigured,
  getMembersFromSupabase,
  MemberService,
  AuditService,
  DeletionRequestService,
  getToken,
  clearToken,
  AUTH_EXPIRED_EVENT,
} from './utils/backendClient';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { MemberManagement } from './components/MemberManagement';
import { AppModalsContainer, InstallPwaModal } from './components/modals';
import { AppSidebar, MainNavTab } from './components/layout/AppSidebar';
import { TerritorialStructurePage } from './components/TerritorialStructurePage';
import { PengurusPortalPage } from './components/PengurusPortalPage';
import { SulutAnalyticsPage } from './components/analytics/SulutAnalyticsPage';
import { PendaftaranEktaDppPage } from './components/PendaftaranEktaDppPage';
import { InventoryPage } from './components/inventory';
import { FinancePage } from './components/finance';
import { KsnPage } from './components/ksn';
import { UserManagementPage } from './components/UserManagementPage';
import { AdminPanelPage } from './components/AdminPanelPage';
import { UserService } from './services/userService';
import {
  syncExistingPushSubscription,
  unsubscribePushOnLogout,
} from './services/pushNotificationService';
import { isDpdMatch, isDpcMatch, isDprtMatch } from './utils/structureReadinessUtils';
import {
  canAccessDashboard,
  getDefaultActiveTab,
  canAccessStructureTab,
  canAccessAnalytics,
  canAccessInventory,
  canAccessFinance,
  canAccessKsn,
  canManageUsers,
  canApproveDeletionRequest,
  isGlobalTerritoryRole,
  isDpcScopedRole,
  isDprtScopedRole,
} from './utils/permissionUtils';
import { LoginPage } from './components/LoginPage';
import { useAppModals } from './hooks/useAppModals';
import { useAppRealtimeSync } from './hooks/useAppRealtimeSync';
import { useMemberCrudHandlers } from './hooks/useMemberCrudHandlers';
import { useAppRouting, parseCurrentRoute, isTabPermitted } from './hooks/useAppRouting';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useAutoAppUpdate } from './hooks/useAutoAppUpdate';
import { AppUpdateBanner } from './components/ui/AppUpdateBanner';
import { APP_CONFIG } from './config/appConfig';
import {
  ChatFloatingButton,
  PengurusChatPopup,
  SuperAdminChatInboxModal,
  supportChatService,
} from './components/chat';
import {
  Sun,
  Moon,
  Menu,
  ArrowLeft,
} from 'lucide-react';

export default function App() {
  const [members, setMembers] = useState<Member[]>(() => loadMembers());
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => loadAuditLogs());
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>(() =>
    loadDeletionRequests()
  );
  const [session, setSession] = useState<UserSession>(() => loadSession());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('nasdem_sulut_authenticated') === 'true' && Boolean(getToken());
  });
  // Hook: PWA Mobile Install & Home Screen Shortcut
  const pwa = usePwaInstall();
  // Fitur Chat Laporan & Keluhan Super Admin DPW
  const [isPengurusChatOpen, setIsPengurusChatOpen] = useState(false);
  const [isSuperAdminInboxOpen, setIsSuperAdminInboxOpen] = useState(false);
  const [unreadSupportChatCount, setUnreadSupportChatCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;

    const checkUnread = async () => {
      try {
        const threads = await supportChatService.getThreads();
        const totalUnread = threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0);
        setUnreadSupportChatCount((prev) => (prev === totalUnread ? prev : totalUnread));
      } catch {
        /* abaikan */
      }
    };

    checkUnread();
    const timer = setInterval(checkUnread, 10000);
    const unsubscribe = supportChatService.subscribe((event) => {
      if (event.type === 'NEW_MESSAGE' || event.type === 'READ_UPDATE') {
        checkUnread();
      }
    });
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [isAuthenticated, session.role, session.adminNik, session.adminName]);

  useEffect(() => {
    const handleOpenChat = () => {
      if (session.role === 'SUPER_ADMIN') {
        setIsSuperAdminInboxOpen(true);
      } else {
        setIsPengurusChatOpen(true);
      }
    };
    window.addEventListener('nasdem_open_support_chat', handleOpenChat);
    return () => window.removeEventListener('nasdem_open_support_chat', handleOpenChat);
  }, [session.role]);

  // Sinkronkan subscription Web Push jika user sudah mengizinkan notif & buka chat dari klik notifikasi
  useEffect(() => {
    if (!isAuthenticated) return;
    syncExistingPushSubscription();

    const params = new URLSearchParams(window.location.search);
    if (params.get('openChat') === '1') {
      if (session.role === 'SUPER_ADMIN') {
        setIsSuperAdminInboxOpen(true);
      } else {
        setIsPengurusChatOpen(true);
      }
      params.delete('openChat');
      params.delete('threadId');
      params.delete('peerId');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OPEN_CHAT_NOTIFICATION') {
        if (session.role === 'SUPER_ADMIN') {
          setIsSuperAdminInboxOpen(true);
        } else {
          setIsPengurusChatOpen(true);
        }
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleSwMessage);
    return () => navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
  }, [isAuthenticated, session.role]);
  // Hook: Application URL Routing & Deep Linking (Two-Way Browser History Sync)
  const {
    activeTab,
    setActiveTab,
    matrixInitialDpd,
    setMatrixInitialDpd,
    matrixInitialDpc,
    setMatrixInitialDpc,
    matrixInitialDprt,
    setMatrixInitialDprt,
    navDpdFilter,
    setNavDpdFilter,
    navStatusFilter,
    setNavStatusFilter,
    navMembershipFilter,
    setNavMembershipFilter,
    cleanScreenParam,
    isCleanMode,
    handleNavigateToTerritory,
    handleNavigateFromDashboard,
    handleTerritoryChange,
  } = useAppRouting({ session, isAuthenticated });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(() => isSupabaseConfigured());
  const [isRealtimeActive, setIsRealtimeActive] = useState<boolean>(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isRefreshingCloud, setIsRefreshingCloud] = useState<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  // State target kader untuk Halaman Penuh e-KTA DPP
  const [dppInitialMember, setDppInitialMember] = useState<Member | null>(null);

  const handleNavigateToDppEkta = useCallback((m?: Member) => {
    setDppInitialMember(m || null);
    setActiveTab('ekta_dpp');
  }, [setActiveTab]);

  // Hook: Modal Dialog States & Helpers
  const modals = useAppModals();

  // Hook: Realtime Cloud Synchronization
  const { loadInitialCloudData } = useAppRealtimeSync({
    isAuthenticated,
    setMembers,
    setAuditLogs,
    setDeletionRequests,
    setIsCloudConnected,
    setIsRealtimeActive,
  });

  // Hook: Member & Audit CRUD Handlers
  const crud = useMemberCrudHandlers({
    members,
    setMembers,
    setAuditLogs,
    deletionRequests,
    setDeletionRequests,
    session,
    showToast,
  });

  // Callback sinkronisasi langsung ketika Nomor e-KTA Resmi DPP (16 digit) diterbitkan
  const handleMemberEktaUpdated = useCallback(
    (nik: string, nokta: string) => {
      setMembers((prev) => {
        const updated = prev.map((m) => (m.nik === nik ? { ...m, nomorEKTA: nokta } : m));
        saveMembers(updated);
        return updated;
      });
      if (modals.selectedMember && modals.selectedMember.nik === nik) {
        modals.setSelectedMember({ ...modals.selectedMember, nomorEKTA: nokta });
      }
      showToast(`✅ Nomor e-KTA Resmi DPP (${nokta}) berhasil disinkronkan untuk NIK ${nik}!`);
    },
    [modals, showToast]
  );

  // Manual Cloud Sync Trigger
  const handleRefreshFromSupabase = async () => {
    if (isRefreshingCloud) return;
    setIsRefreshingCloud(true);
    showToast('Sedang menarik seluruh data terbaru dari database server...');
    try {
      const cloudMembers = await getMembersFromSupabase({ force: true });
      if (cloudMembers !== null) {
        setMembers(cloudMembers);
        saveMembers(cloudMembers);
        showToast(`✅ Berhasil menarik ${cloudMembers.length} data kader langsung dari server live!`);
      } else {
        showToast('⚠️ Gagal menarik data dari Backend. Pastikan backend aktif.');
      }
    } catch (e: any) {
      console.error('Error saat refresh cloud:', e);
      showToast(`⚠️ Terjadi kesalahan: ${e.message || e}`);
    } finally {
      setIsRefreshingCloud(false);
    }
  };

  // Guard: Anggota biasa tanpa SK HANYA boleh mengakses portal (Profil Saya),
  // dan Admin Inventory HANYA mengakses halaman Inventaris Kantor.
  useEffect(() => {
    if (session?.role === 'ANGGOTA' && activeTab !== 'portal') {
      setActiveTab('portal');
    } else if (session?.role === 'ADMIN_INVENTORY' && activeTab !== 'inventory') {
      setActiveTab('inventory');
    } else if (
      session?.role === 'WAKIL_BENDAHARA' &&
      activeTab !== 'finance' &&
      activeTab !== 'inventory'
    ) {
      setActiveTab('finance');
    }
  }, [session?.role, activeTab]);

  const handleLoginSuccess = (userSession: UserSession) => {
    MemberService.invalidateCache();
    AuditService.invalidateCache();
    DeletionRequestService.invalidateCache();
    setIsSuperAdminInboxOpen(false);
    setIsPengurusChatOpen(false);
    const wasAlreadyAuthenticated = isAuthenticated;
    setSession(userSession);
    saveSession(userSession);
    setIsAuthenticated(true);
    localStorage.setItem('nasdem_sulut_authenticated', 'true');
    showToast(`Selamat datang, ${userSession.adminName}`);
    // Jika sebelumnya false -> useEffect di useAppRealtimeSync otomatis memanggil loadInitialCloudData sekali
    if (wasAlreadyAuthenticated) {
      loadInitialCloudData();
    }
    const parsed = parseCurrentRoute();
    if (parsed.tab && isTabPermitted(parsed.tab, userSession)) {
      setActiveTab(parsed.tab);
    } else {
      setActiveTab(getDefaultActiveTab(userSession));
    }
  };

  useEffect(() => {
    const handleAuthExpired = () => {
      void unsubscribePushOnLogout();
      MemberService.invalidateCache();
      AuditService.invalidateCache();
      DeletionRequestService.invalidateCache();
      setIsAuthenticated(false);
      localStorage.removeItem('nasdem_sulut_authenticated');
      clearToken();
      showToast('⚠️ Sesi login telah berakhir atau belum terautentikasi. Silakan masuk kembali.');
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    };
  }, [showToast]);

  const handleLogout = () => {
    void unsubscribePushOnLogout();
    MemberService.invalidateCache();
    AuditService.invalidateCache();
    DeletionRequestService.invalidateCache();
    setIsSuperAdminInboxOpen(false);
    setIsPengurusChatOpen(false);
    setIsAuthenticated(false);
    localStorage.removeItem('nasdem_sulut_authenticated');
    UserService.logout();
  };

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('sulut_ekta_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.getElementById('app-theme-color');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#0f172a' : '#ffffff');
    }
    localStorage.setItem('sulut_ekta_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const pendingDeletionCount = useMemo(() => {
    const pending = deletionRequests.filter((r) => r.status === 'PENDING');
    if (!session || canApproveDeletionRequest(session) || session.role === 'ADMIN_DPW') {
      return pending.length;
    }
    return pending.filter((r) => {
      if (session.dpdAccess && session.dpdAccess !== 'ALL') {
        if (!isDpdMatch(r.dpd, session.dpdAccess)) return false;
      }
      if (isDpcScopedRole(session.role) || isDprtScopedRole(session.role)) {
        if (session.dpcAccess && session.dpcAccess !== 'ALL' && session.dpcAccess !== 'Umum (DPD)') {
          if (!isDpcMatch(r.dpc, session.dpcAccess)) return false;
        }
      }
      if (isDprtScopedRole(session.role)) {
        if (session.dprtAccess && session.dprtAccess !== 'ALL' && session.dprtAccess !== 'Pusat/Umum') {
          if (!isDprtMatch(r.dprt, session.dprtAccess)) return false;
        }
      }
      return true;
    }).length;
  }, [deletionRequests, session]);

  // Auto-repair & sanitize DPC/DPRt access for DPC and DPRt roles if cached as 'ALL' or 'Umum'
  useEffect(() => {
    if (session && isDpcScopedRole(session.role) && (!session.dpcAccess || session.dpcAccess === 'ALL' || session.dpcAccess === 'Umum (DPD)')) {
      const myMember = members.find((m) => m.nik === session.adminNik);
      if (myMember) {
        const dpcPos = myMember.positions?.find(
          (p) => p.tingkatKepengurusan === 'DPC' && p.dpc && p.dpc !== 'ALL' && p.dpc !== 'Umum (DPD)' && p.dpc !== '-'
        );
        const resolvedDpc = dpcPos?.dpc || (myMember.dpc && myMember.dpc !== 'ALL' && myMember.dpc !== 'Umum (DPD)' && myMember.dpc !== '-' ? myMember.dpc : '');
        if (resolvedDpc) {
          const updatedSession: UserSession = {
            ...session,
            dpcAccess: resolvedDpc,
            jabatan: dpcPos?.jabatan || session.jabatan,
          };
          setSession(updatedSession);
          saveSession(updatedSession);
        }
      }
    } else if (session && isDprtScopedRole(session.role) && (!session.dprtAccess || session.dprtAccess === 'ALL' || session.dprtAccess === 'Pusat/Umum')) {
      const myMember = members.find((m) => m.nik === session.adminNik);
      if (myMember) {
        const dprtPos = myMember.positions?.find(
          (p) => p.tingkatKepengurusan === 'DPRt' && p.dprt && p.dprt !== 'ALL' && p.dprt !== 'Pusat/Umum' && p.dprt !== '-'
        );
        const resolvedDprt = dprtPos?.dprt || (myMember.dprt && myMember.dprt !== 'ALL' && myMember.dprt !== 'Pusat/Umum' && myMember.dprt !== '-' ? myMember.dprt : '');
        const resolvedDpc = dprtPos?.dpc || (myMember.dpc && myMember.dpc !== 'ALL' && myMember.dpc !== 'Umum (DPD)' && myMember.dpc !== '-' ? myMember.dpc : session.dpcAccess);
        if (resolvedDprt) {
          const updatedSession: UserSession = {
            ...session,
            dpcAccess: resolvedDpc,
            dprtAccess: resolvedDprt,
            jabatan: dprtPos?.jabatan || session.jabatan,
          };
          setSession(updatedSession);
          saveSession(updatedSession);
        }
      }
    }
  }, [session, members]);

  // Isolasi Data: Hak Akses Teritorial & Peran (Super Admin, DPW, DPD, DPC, DPRt, Inventory, Anggota)
  const accessibleMembers = useMemo(() => {
    if (!session) return [];
    if (isGlobalTerritoryRole(session.role)) {
      return members;
    }
    if (session.role === 'ADMIN_INVENTORY' || session.role === 'WAKIL_BENDAHARA') {
      return [];
    }
    if (session.role === 'ANGGOTA') {
      const myNik = (session.adminNik || '').trim();
      return myNik ? members.filter((m) => m.nik === myNik) : [];
    }

    const dpdWant = (session.dpdAccess || '').trim();
    if (!dpdWant || dpdWant === 'ALL' || dpdWant === '-' || dpdWant === 'Sulawesi Utara') {
      return [];
    }

    const dpcWant =
      session.dpcAccess && session.dpcAccess !== 'ALL' && session.dpcAccess !== 'Umum (DPD)' && session.dpcAccess !== '-'
        ? session.dpcAccess.trim()
        : '';
    if ((isDpcScopedRole(session.role) || isDprtScopedRole(session.role)) && !dpcWant) {
      return [];
    }

    const dprtWant =
      session.dprtAccess && session.dprtAccess !== 'ALL' && session.dprtAccess !== 'Pusat/Umum' && session.dprtAccess !== '-'
        ? session.dprtAccess.trim()
        : '';
    if (isDprtScopedRole(session.role) && !dprtWant) {
      return [];
    }

    return members.filter((m) => {
      if (!isDpdMatch(m.dpd, dpdWant)) return false;
      if ((isDpcScopedRole(session.role) || isDprtScopedRole(session.role)) && !isDpcMatch(m.dpc, dpcWant)) {
        return false;
      }
      if (isDprtScopedRole(session.role) && !isDprtMatch(m.dprt, dprtWant)) {
        return false;
      }
      return true;
    });
  }, [members, session]);

  // Tab Guard: Cegah akses di luar kewenangan peran
  useEffect(() => {
    if (session?.role === 'ADMIN_INVENTORY') {
      if (activeTab !== 'inventory') {
        setActiveTab('inventory');
      }
      return;
    }
    if (session?.role === 'WAKIL_BENDAHARA') {
      if (activeTab !== 'finance' && activeTab !== 'inventory') {
        setActiveTab('finance');
      }
      return;
    }
    if (session?.role === 'KSN') {
      if (activeTab !== 'ksn') {
        setActiveTab('ksn');
      }
      return;
    }
    if (!canAccessDashboard(session) && activeTab === 'dashboard') {
      setActiveTab('portal');
      return;
    }
    if (activeTab === 'analytics' && !canAccessAnalytics(session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'dpw' && !canAccessStructureTab('dpw', session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'dpd' && !canAccessStructureTab('dpd', session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'dpc' && !canAccessStructureTab('dpc', session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'dprt' && !canAccessStructureTab('dprt', session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'ekta_dpp' && session?.role === 'ANGGOTA') {
      setActiveTab('portal');
      return;
    }
    if (activeTab === 'inventory' && !canAccessInventory(session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'finance' && !canAccessFinance(session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'ksn' && !canAccessKsn(session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'users' && !canManageUsers(session)) {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
    if (activeTab === 'admin_panel' && session?.role !== 'SUPER_ADMIN') {
      setActiveTab(getDefaultActiveTab(session));
      return;
    }
  }, [session, activeTab]);

  const handleSelectSession = (newSession: UserSession) => {
    setIsSuperAdminInboxOpen(false);
    setIsPengurusChatOpen(false);
    setSession(newSession);
    saveSession(newSession);
    showToast(`Beralih ke peran: ${newSession.jabatan}`);
  };

  // Hook: Auto-check & auto-refresh versi aplikasi terbaru saat kembali ke PWA / background deploy
  const appUpdate = useAutoAppUpdate();

  // If not logged in, display full LoginPage (plus auto-open Install PWA if accessed via QR ?install=1)
  if (!isAuthenticated) {
    return (
      <>
        <AppUpdateBanner
          visible={appUpdate.updateAvailable}
          isReloading={appUpdate.isReloading}
          latestVersion={appUpdate.latestVersion}
          onReloadNow={appUpdate.reloadNow}
        />
        <LoginPage onLoginSuccess={handleLoginSuccess} />
        <InstallPwaModal
          isOpen={pwa.isInstallModalOpen}
          onClose={pwa.closeInstallModal}
          isInstallable={pwa.isInstallable}
          isInstalled={pwa.isInstalled}
          isIos={pwa.isIos}
          isAndroid={pwa.isAndroid}
          isInAppBrowser={pwa.isInAppBrowser}
          isQrInstallMode={pwa.isQrInstallMode}
          onTriggerInstall={pwa.triggerInstall}
        />
      </>
    );
  }

  // Standalone Clean Video Wall Mode (khusus monitor layar terpisah)
  if (isCleanMode && canAccessAnalytics(session) && activeTab === 'analytics') {
    return (
      <SulutAnalyticsPage
        members={members}
        session={session}
        onRefreshCloud={handleRefreshFromSupabase}
        isRefreshingCloud={isRefreshingCloud}
        initialScreen={cleanScreenParam}
        isCleanMode={true}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-slate-100/70 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex font-sans transition-colors duration-150">
      <AppUpdateBanner
        visible={appUpdate.updateAvailable}
        isReloading={appUpdate.isReloading}
        latestVersion={appUpdate.latestVersion}
        onReloadNow={appUpdate.reloadNow}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-safe-toast right-4 sm:right-6 left-4 sm:left-auto z-50 bg-white dark:bg-slate-900 border border-amber-500/80 text-slate-900 dark:text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-xs animate-in fade-in slide-in-from-bottom-3 duration-200">
          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Left Sidebar Navigation */}
      <AppSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        session={session}
        totalMembersCount={accessibleMembers.length}
        auditLogsCount={auditLogs.length}
        pendingDeletionCount={pendingDeletionCount}
        isCloudConnected={isCloudConnected}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenPrintReport={modals.openPrintReport}
        onOpenRoleModal={() => modals.setIsRoleModalOpen(true)}
        onOpenAuditModal={() => modals.setIsAuditModalOpen(true)}
        onOpenDeletionApproval={() => modals.setIsDeletionApprovalOpen(true)}
        onOpenUserManagement={() => setActiveTab('users')}
        onOpenReferralHub={() => modals.setIsReferralHubOpen(true)}
        onOpenInstallPwa={pwa.openInstallModal}
        onOpenSuperAdminInbox={() => setIsSuperAdminInboxOpen(true)}
        onOpenPengurusChat={() => setIsPengurusChatOpen(true)}
        unreadChatCount={unreadSupportChatCount}
        onLogout={handleLogout}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      {/* 2. Main Viewport Container (Full-Fluid Desktop Workspace) */}
      <div
        className={`flex-1 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        } flex flex-col min-w-0 min-h-dvh transition-all duration-200`}
      >
        {/* Minimalist Top Bar: Mobile Hamburger + Breadcrumb + Quick Tools */}
        <header className="no-print sticky top-0 z-30 pt-safe-ios pl-safe pr-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
          <div className="px-4 sm:px-5 lg:px-7 2xl:px-8 h-15 flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Buka Navigasi Menu"
              className="lg:hidden w-11 h-11 flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0"
              title="Buka Navigasi Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeTab !== getDefaultActiveTab(session) && (
              <button
                onClick={() => setActiveTab(getDefaultActiveTab(session))}
                className="btn-white flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-2xs shrink-0"
                title="Kembali ke Halaman Utama"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                <span className="hidden sm:inline">Kembali</span>
              </button>
            )}

            <div className="flex items-center min-w-0">
              <span
                className="font-bold text-xs sm:text-sm md:text-base text-slate-900 dark:text-white truncate block"
                title={
                  activeTab === 'dashboard'
                    ? 'Dashboard Eksekutif'
                    : activeTab === 'analytics'
                    ? 'Pusat Analisis & Visualisasi Data Teritorial'
                    : activeTab === 'portal'
                    ? 'Profil Saya'
                    : activeTab === 'dpw'
                    ? 'Susunan Pengurus DPW Sulut'
                    : activeTab === 'dpd'
                    ? 'Susunan Pengurus DPD Kab/Kota'
                    : activeTab === 'dpc'
                    ? 'Susunan Pengurus DPC Kecamatan'
                    : activeTab === 'dprt'
                    ? 'Susunan Pengurus DPRt Ranting Desa'
                    : activeTab === 'inventory'
                    ? 'Inventaris & Aset Kantor DPW Sulut (5 Lantai)'
                    : activeTab === 'finance'
                    ? 'Keuangan DPW Sulut: Iuran Fraksi, DPP & Kas Kantor'
                    : activeTab === 'ksn'
                    ? 'Komisi Saksi NasDem (KSN): TPS, Surat Suara & Tracking'
                    : activeTab === 'users'
                    ? 'Manajemen Akun Admin & Hak Akses'
                    : activeTab === 'admin_panel'
                    ? 'Panel Admin — Pemantauan Angka Data Real-Time'
                    : 'Database Seluruh Kader Daerah'
                }
              >
                {activeTab === 'dashboard' && 'Dashboard'}
                {activeTab === 'analytics' && 'Pusat Analisis & Visualisasi Data (Command Center)'}
                {activeTab === 'portal' && 'Profil Saya'}
                {activeTab === 'ekta_dpp' && 'Pendaftaran Anggota (e-KTA Resmi DPP)'}
                {activeTab === 'dpw' && 'Susunan Pengurus DPW Sulut'}
                {activeTab === 'dpd' && 'Susunan Pengurus DPD Kab/Kota'}
                {activeTab === 'dpc' && 'Susunan Pengurus DPC Kecamatan'}
                {activeTab === 'dprt' && 'Susunan Pengurus DPRt Desa'}
                {activeTab === 'inventory' && 'Inventaris Kantor DPW Sulut (5 Lantai)'}
                {activeTab === 'finance' && 'Keuangan DPW Sulut'}
                {activeTab === 'ksn' && 'Komisi Saksi NasDem (KSN)'}
                {activeTab === 'users' && 'Manajemen Akun Admin & Hak Akses'}
                {activeTab === 'admin_panel' && 'Panel Admin (Real-Time)'}
                {activeTab === 'members' && (
                  isDprtScopedRole(session?.role)
                    ? `Pencarian DPRt (${session?.dprtAccess && session.dprtAccess !== 'ALL' ? session.dprtAccess : 'Ranting'})`
                    : isDpcScopedRole(session?.role)
                    ? `Pencarian DPC (${session?.dpcAccess || ''})`
                    : session?.dpdAccess && session.dpdAccess !== 'ALL'
                    ? `Pencarian DPD (${session.dpdAccess})`
                    : isGlobalTerritoryRole(session?.role)
                    ? 'Pencarian Anggota Wilayah Sulut'
                    : 'Database Kader Daerah'
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={toggleTheme}
              className="btn-white p-2 rounded-xl text-xs font-medium cursor-pointer border border-slate-200 dark:border-slate-700"
              title={theme === 'light' ? 'Mode Malam' : 'Mode Terang'}
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 text-slate-600" />
              ) : (
                <Sun className="w-4 h-4 text-slate-300" />
              )}
            </button>

            {session?.role !== 'ANGGOTA' &&
              session?.role !== 'ADMIN_INVENTORY' &&
              session?.role !== 'WAKIL_BENDAHARA' && (
              <button
                onClick={modals.openPrintReport}
                className="btn-white hidden md:inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer shadow-2xs text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                title="Cetak Laporan PDF Ringkasan Atasan"
                aria-label="Laporan PDF"
              >
                <span>Laporan PDF</span>
              </button>
            )}
          </div>
          </div>
        </header>

        {/* Main Content Area: Full-Width Desktop Workspace */}
        <main
          className={`flex-1 w-full max-w-none pb-safe-page ${
            activeTab === 'analytics'
              ? 'px-2 sm:px-4 lg:px-6 py-4'
              : 'px-3 sm:px-5 lg:px-6 2xl:px-8 py-4 sm:py-6'
          }`}
        >
          <div key={activeTab} className="animate-page-enter">
            {/* Tab 1: Executive Dashboard */}
            {activeTab === 'dashboard' && (
            <ExecutiveDashboard
              members={accessibleMembers}
              session={session}
              onOpenPrintReport={modals.openPrintReport}
              onOpenUserManagement={() => setActiveTab('users')}
              onOpenDownloadTemplate={() => modals.setIsTemplateHubOpen(true)}
              onOpenReferralHub={() => modals.setIsReferralHubOpen(true)}
              onRefreshCloud={handleRefreshFromSupabase}
              isRefreshingCloud={isRefreshingCloud}
              onNavigateToMembers={handleNavigateFromDashboard}
              onOpenCardModal={modals.openCardModal}
              onAddMembers={(newMembers) => {
                crud.handleImportSuccess(newMembers, newMembers.length);
              }}
              onOpenTerritorialMatrix={handleNavigateToTerritory}
            />
          )}

          {/* Tab 1.2: Pusat Analisis & Visualisasi Data */}
          {activeTab === 'analytics' && canAccessAnalytics(session) && (
            <SulutAnalyticsPage
              members={members}
              session={session}
              onRefreshCloud={handleRefreshFromSupabase}
              isRefreshingCloud={isRefreshingCloud}
              initialScreen={cleanScreenParam}
              isCleanMode={false}
            />
          )}

          {/* Tab 1.5: Portal Mandiri Pengurus (DPW, DPD, DPC, DPRt) / Profil Saya (Anggota) */}
          {activeTab === 'portal' && (
            <PengurusPortalPage
              members={accessibleMembers}
              session={session}
              onAddMember={crud.handleAddMember}
              onRefreshCloud={handleRefreshFromSupabase}
              isRefreshingCloud={isRefreshingCloud}
              onOpenCardModal={modals.openCardModal}
              onMemberEktaUpdated={handleMemberEktaUpdated}
              onNavigateToEktaDpp={() => handleNavigateToDppEkta()}
              onNavigateToPendaftaran={() => setActiveTab('ekta_dpp')}
              onSessionUpdated={(nextSession) => {
                setSession(nextSession);
                saveSession(nextSession);
              }}
            />
          )}

          {/* Tab 1.7: Halaman Penuh Pendaftaran Anggota & Penerbitan e-KTA Resmi DPP */}
          {activeTab === 'ekta_dpp' && session?.role !== 'ANGGOTA' && (
            <PendaftaranEktaDppPage
              members={accessibleMembers}
              session={session}
              initialMember={dppInitialMember}
              onMemberEktaUpdated={handleMemberEktaUpdated}
              onBackToDashboard={() => setActiveTab('dashboard')}
              onNavigateToMembers={() => setActiveTab('members')}
            />
          )}

          {/* Tab 2: Pengurus DPW */}
          {activeTab === 'dpw' && canAccessStructureTab('dpw', session) && (
            <TerritorialStructurePage
              level="DPW"
              members={accessibleMembers}
              session={session}
              onSaveMembersBatch={crud.handleBatchSaveTerritorialMembers}
              onDeleteMembersBatch={crud.handleBatchDeleteTerritorialMembers}
              onRefreshCloud={handleRefreshFromSupabase}
              isRefreshingCloud={isRefreshingCloud}
              onOpenCardModal={modals.openCardModal}
              onOpenDetailModal={modals.openDetailModal}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* Tab 3: Pengurus DPD */}
          {activeTab === 'dpd' && (
            <TerritorialStructurePage
              level="DPD"
              members={accessibleMembers}
              session={session}
              initialDpd={session?.dpdAccess && session?.dpdAccess !== 'ALL' ? session.dpdAccess : matrixInitialDpd}
              onTerritoryChange={handleTerritoryChange}
              onSaveMembersBatch={crud.handleBatchSaveTerritorialMembers}
              onDeleteMembersBatch={crud.handleBatchDeleteTerritorialMembers}
              onRefreshCloud={handleRefreshFromSupabase}
              isRefreshingCloud={isRefreshingCloud}
              onOpenCardModal={modals.openCardModal}
              onOpenDetailModal={modals.openDetailModal}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* Tab 4: Pengurus DPC */}
          {activeTab === 'dpc' && (
            <TerritorialStructurePage
              level="DPC"
              members={accessibleMembers}
              session={session}
              initialDpd={session?.dpdAccess && session?.dpdAccess !== 'ALL' ? session.dpdAccess : matrixInitialDpd}
              initialDpc={
                (isDpcScopedRole(session?.role) || isDprtScopedRole(session?.role)) &&
                session?.dpcAccess &&
                session?.dpcAccess !== 'ALL' &&
                session?.dpcAccess !== 'Umum (DPD)'
                  ? session.dpcAccess
                  : matrixInitialDpc
              }
              onTerritoryChange={handleTerritoryChange}
              onSaveMembersBatch={crud.handleBatchSaveTerritorialMembers}
              onDeleteMembersBatch={crud.handleBatchDeleteTerritorialMembers}
              onRefreshCloud={handleRefreshFromSupabase}
              isRefreshingCloud={isRefreshingCloud}
              onOpenCardModal={modals.openCardModal}
              onOpenDetailModal={modals.openDetailModal}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* Tab 5: Pengurus DPRt */}
          {activeTab === 'dprt' && (
            <TerritorialStructurePage
              level="DPRt"
              members={accessibleMembers}
              session={session}
              initialDpd={session?.dpdAccess && session?.dpdAccess !== 'ALL' ? session.dpdAccess : matrixInitialDpd}
              initialDpc={
                (isDpcScopedRole(session?.role) || isDprtScopedRole(session?.role)) &&
                session?.dpcAccess &&
                session?.dpcAccess !== 'ALL' &&
                session?.dpcAccess !== 'Umum (DPD)'
                  ? session.dpcAccess
                  : matrixInitialDpc
              }
              initialDprt={
                isDprtScopedRole(session?.role) &&
                session?.dprtAccess &&
                session?.dprtAccess !== 'ALL' &&
                session?.dprtAccess !== 'Pusat/Umum'
                  ? session.dprtAccess
                  : matrixInitialDprt
              }
              onTerritoryChange={handleTerritoryChange}
              onSaveMembersBatch={crud.handleBatchSaveTerritorialMembers}
              onDeleteMembersBatch={crud.handleBatchDeleteTerritorialMembers}
              onRefreshCloud={handleRefreshFromSupabase}
              isRefreshingCloud={isRefreshingCloud}
              onOpenCardModal={modals.openCardModal}
              onOpenDetailModal={modals.openDetailModal}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {/* Tab 6: Member Management */}
          {activeTab === 'members' && (
            <MemberManagement
              members={accessibleMembers}
              session={session}
              initialDpdFilter={navDpdFilter}
              initialStatusFilter={navStatusFilter}
              initialMembershipFilter={navMembershipFilter}
              onOpenAddModal={() => setActiveTab('ekta_dpp')}
              onOpenDppEktaModal={(m) => handleNavigateToDppEkta(m)}
              onOpenStatusModal={modals.openStatusModal}
              onOpenCardModal={modals.openCardModal}
              onOpenEditModal={modals.openEditModal}
              onOpenDetailModal={modals.openDetailModal}
              onOpenDeletionRequest={modals.openDeletionRequest}
              onDirectDelete={crud.handleDirectDeleteMember}
              onBackToDashboard={() => setActiveTab('dashboard')}
              onOpenPrintWithMembers={modals.openPrintWithMembers}
            />
          )}

          {/* Tab 7: Inventaris Kantor DPW Sulut (5 Lantai) - SUPER ADMIN, ADMIN INVENTORY & WAKIL BENDAHARA */}
          {activeTab === 'inventory' && canAccessInventory(session) && (
            <InventoryPage session={session} showToast={showToast} />
          )}

          {/* Tab 8: Modul Keuangan DPW (Iuran Fraksi, DPP & Kas) - SUPER ADMIN & WAKIL BENDAHARA */}
          {activeTab === 'finance' && canAccessFinance(session) && (
            <FinancePage session={session} showToast={showToast} />
          )}

          {/* Tab KSN: Komisi Saksi NasDem - HANYA SUPER ADMIN & ROLE KSN */}
          {activeTab === 'ksn' && canAccessKsn(session) && session && (
            <KsnPage session={session} showToast={showToast} />
          )}

          {/* Tab 9: Manajemen Akun Admin & Hak Akses (1 Halaman Penuh - SUPER ADMIN) */}
          {activeTab === 'users' && canManageUsers(session) && (
            <UserManagementPage
              members={members}
              session={session}
              onBackToDashboard={() => setActiveTab('dashboard')}
              onRecordAudit={crud.recordAuditLog}
            />
          )}

          {/* Tab 10: Panel Admin Real-Time Numbers Telemetry (HANYA SUPER ADMIN) */}
          {activeTab === 'admin_panel' && session?.role === 'SUPER_ADMIN' && (
            <AdminPanelPage />
          )}
          </div>
        </main>

        {/* Footer */}
        <footer className="no-print mt-auto border-t border-slate-200/90 dark:border-slate-900 bg-white/80 dark:bg-slate-950/80 py-5 text-slate-500 text-xs transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
              <span className="font-semibold text-slate-800 dark:text-slate-300">DPW Partai NasDem Sulut</span>
              <span>·</span>
              <span>Sistem Manajemen kepengurusan dan keanggotaan Realtime</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="hidden md:inline font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                {members.filter((m) => m.status === 'Aktif').length} Kader Aktif
              </span>
              <span
                title={`Versi aplikasi v${APP_CONFIG.version} (Build: ${APP_CONFIG.buildId})`}
                className="inline-flex items-center gap-1.5 font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 select-none"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    appUpdate.updateAvailable ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                />
                <span>v{APP_CONFIG.version}</span>
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* Render All Application Modals via Container */}
      <AppModalsContainer
        modals={modals}
        members={members}
        auditLogs={auditLogs}
        deletionRequests={deletionRequests}
        session={session}
        onSelectSession={handleSelectSession}
        onAddMember={crud.handleAddMember}
        onEditMember={crud.handleEditMember}
        onSaveStatus={crud.handleSaveStatus}
        onSubmitDeletionRequest={crud.handleSubmitDeletionRequest}
        onApproveDeletionRequest={crud.handleApproveDeletionRequest}
        onRejectDeletionRequest={crud.handleRejectDeletionRequest}
        onRecordAuditLog={crud.recordAuditLog}
        onNavigateToTerritory={handleNavigateToTerritory}
        onClearAuditLogs={() => setAuditLogs([])}
        onMemberEktaUpdated={handleMemberEktaUpdated}
        onNavigateToDppEkta={handleNavigateToDppEkta}
        isInstallPwaOpen={pwa.isInstallModalOpen}
        onCloseInstallPwa={pwa.closeInstallModal}
        isInstallable={pwa.isInstallable}
        isInstalled={pwa.isInstalled}
        isIos={pwa.isIos}
        isAndroid={pwa.isAndroid}
        isInAppBrowser={pwa.isInAppBrowser}
        isQrInstallMode={pwa.isQrInstallMode}
        onTriggerInstall={pwa.triggerInstall}
      />

      {/* Floating Button Bantuan & Laporan */}
      <ChatFloatingButton
        isOpen={isPengurusChatOpen || isSuperAdminInboxOpen}
        unreadCount={unreadSupportChatCount}
        role={session.role}
        onClick={() => {
          if (session.role === 'SUPER_ADMIN') {
            setIsSuperAdminInboxOpen(true);
          } else {
            setIsPengurusChatOpen(true);
          }
        }}
      />

      {/* Pop-up Chat Khusus Pengurus & Anggota */}
      {session.role !== 'SUPER_ADMIN' && (
        <PengurusChatPopup
          isOpen={isPengurusChatOpen}
          onClose={() => setIsPengurusChatOpen(false)}
          session={session}
        />
      )}

      {/* Modal Inbox Khusus Super Admin */}
      {session.role === 'SUPER_ADMIN' && (
        <SuperAdminChatInboxModal
          isOpen={isSuperAdminInboxOpen}
          onClose={() => setIsSuperAdminInboxOpen(false)}
          session={session}
        />
      )}
    </div>
  );
}
