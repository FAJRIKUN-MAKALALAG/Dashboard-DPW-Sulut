import React, { useState, useMemo } from 'react';
import { AuditLog, AuditLogDetailResponse, Member, UserSession } from '../types';
import { SULUT_REGIONS } from '../data/sulutRegions';
import { ChevronDown, ChevronUp, Eye, Loader2, MapPin, Search, SlidersHorizontal, UserCheck, X } from 'lucide-react';
import { AuditService } from '../services/auditService';
import { MemberService } from '../services/memberService';
import { saveAuditLogs } from '../utils/storage';
import { parseWitaTimestampToDate } from '../utils/dateTimeUtils';

interface AuditTrailModalProps {
  isOpen: boolean;
  onClose: () => void;
  logs: AuditLog[];
  session?: UserSession;
  onClearLogs?: () => void;
  members?: Member[];
  onOpenMemberDetail?: (m: Member) => void;
  onNavigateToTerritory?: (dpd?: string, dpc?: string, level?: 'DPW' | 'DPD' | 'DPC' | 'DPRt') => void;
}

type ActionFilterType = 'ALL' | 'STATUS_CHANGE' | 'CREATE' | 'IMPORT_MASSAL' | 'UPDATE' | 'DELETE' | 'DELETE_REQUEST' | 'SELF_UPDATE';
type TimeFilterType = 'ALL' | 'TODAY' | '7DAYS' | '30DAYS';

export const AuditTrailModal: React.FC<AuditTrailModalProps> = ({
  isOpen,
  onClose,
  logs,
  session,
  onClearLogs,
  members = [],
  onOpenMemberDetail,
  onNavigateToTerritory,
}) => {
  // Clear All Audit State (Khusus Super Admin)
  const [isClearing, setIsClearing] = useState(false);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [clearSuccessMsg, setClearSuccessMsg] = useState<string | null>(null);
  const [clearErrorMsg, setClearErrorMsg] = useState<string | null>(null);

  // Detail Drawer / Expand State per Log
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [detailCache, setDetailCache] = useState<Record<string, AuditLogDetailResponse>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<Record<string, string>>({});
  const [detailItemSearch, setDetailItemSearch] = useState<string>('');
  const [loadingMemberNik, setLoadingMemberNik] = useState<string | null>(null);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDpd, setSelectedDpd] = useState<string>('ALL');
  const [selectedAction, setSelectedAction] = useState<ActionFilterType>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedTime, setSelectedTime] = useState<TimeFilterType>('ALL');
  const [selectedActor, setSelectedActor] = useState<string>('ALL');
  const [showMobileFilters, setShowMobileFilters] = useState<boolean>(false);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);

  const handleToggleDetail = async (logId: string) => {
    if (expandedLogId === logId) {
      setExpandedLogId(null);
      return;
    }
    setExpandedLogId(logId);
    setDetailItemSearch('');
    if (detailCache[logId]) return;

    setLoadingDetailId(logId);
    setDetailError((prev) => {
      const next = { ...prev };
      delete next[logId];
      return next;
    });
    try {
      const detail = await AuditService.getDetail(logId);
      setDetailCache((prev) => ({ ...prev, [logId]: detail }));
    } catch (err: any) {
      setDetailError((prev) => ({
        ...prev,
        [logId]: err?.message || 'Gagal memuat detail riwayat audit.',
      }));
    } finally {
      setLoadingDetailId(null);
    }
  };

  const handleOpenProfile = async (nik: string) => {
    if (!onOpenMemberDetail || !nik || nik === '-') return;
    const local = members.find((m) => m.nik === nik);
    if (local) {
      onOpenMemberDetail(local);
      return;
    }
    setLoadingMemberNik(nik);
    try {
      const fetched = await MemberService.getByNik(nik);
      if (fetched) {
        onOpenMemberDetail(fetched);
      }
    } catch {
      // ignore
    } finally {
      setLoadingMemberNik(null);
    }
  };

  const handleExecuteClearAll = async () => {
    setIsClearing(true);
    setClearErrorMsg(null);
    try {
      await AuditService.clearAll();
      saveAuditLogs([]);
      if (onClearLogs) onClearLogs();
      setShowConfirmClear(false);
      setClearSuccessMsg('Seluruh riwayat audit berhasil dibersihkan dari server database.');
      setTimeout(() => setClearSuccessMsg(null), 4000);
    } catch (err: any) {
      setClearErrorMsg(err.message || 'Gagal menghapus riwayat audit.');
    } finally {
      setIsClearing(false);
    }
  };

  // Set default DPD filter if user is local admin
  React.useEffect(() => {
    if (session && session.role !== 'SUPER_ADMIN' && session.dpdAccess && session.dpdAccess !== 'ALL') {
      setSelectedDpd(session.dpdAccess);
    }
  }, [session]);

  // Unique list of actors/operators from logs
  const uniqueActors = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => {
      if (l.actor) set.add(l.actor);
    });
    return Array.from(set).sort();
  }, [logs]);

  // Filter computation
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // 1. Text Search (Name, NIK, Actor, Reason, DPD, DPC, DPRt, Tingkat)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = log.memberName.toLowerCase().includes(q);
        const matchNik = log.memberNik.toLowerCase().includes(q);
        const matchActor = log.actor?.toLowerCase().includes(q);
        const matchReason = log.reason?.toLowerCase().includes(q);
        const matchDpd = log.dpd?.toLowerCase().includes(q);
        const matchDpc = log.dpc?.toLowerCase().includes(q);
        const matchDprt = log.dprt?.toLowerCase().includes(q);
        const matchTingkat = log.tingkat?.toLowerCase().includes(q);
        if (!matchName && !matchNik && !matchActor && !matchReason && !matchDpd && !matchDpc && !matchDprt && !matchTingkat) {
          return false;
        }
      }

      // 2. DPD Filter
      if (selectedDpd !== 'ALL' && log.dpd !== selectedDpd) {
        return false;
      }

      // 3. Action Filter
      if (selectedAction !== 'ALL' && log.action !== selectedAction) {
        return false;
      }

      // 4. Status Filter (matches newStatus or previousStatus)
      if (selectedStatus !== 'ALL') {
        const matchesNew = log.newStatus === selectedStatus;
        const matchesPrev = log.previousStatus === selectedStatus;
        if (!matchesNew && !matchesPrev) {
          return false;
        }
      }

      // 5. Actor Filter
      if (selectedActor !== 'ALL' && log.actor !== selectedActor) {
        return false;
      }

      // 6. Time Filter (WITA / UTC+8 aware)
      if (selectedTime !== 'ALL' && log.timestamp) {
        const logDate = parseWitaTimestampToDate(log.timestamp);
        if (logDate) {
          const now = new Date();
          const diffMs = now.getTime() - logDate.getTime();
          const diffDays = diffMs / (1000 * 60 * 60 * 24);

          if (selectedTime === 'TODAY' && diffDays > 1) return false;
          if (selectedTime === '7DAYS' && diffDays > 7) return false;
          if (selectedTime === '30DAYS' && diffDays > 30) return false;
        }
      }

      return true;
    });
  }, [logs, searchQuery, selectedDpd, selectedAction, selectedStatus, selectedActor, selectedTime]);

  const activeDropdownFilterCount =
    (selectedDpd !== 'ALL' ? 1 : 0) +
    (selectedAction !== 'ALL' ? 1 : 0) +
    (selectedStatus !== 'ALL' ? 1 : 0) +
    (selectedTime !== 'ALL' ? 1 : 0) +
    (selectedActor !== 'ALL' ? 1 : 0);

  const hasActiveFilter = searchQuery.trim() !== '' || activeDropdownFilterCount > 0;

  const resetAllFilters = () => {
    setSearchQuery('');
    if (!session || session.role === 'SUPER_ADMIN') {
      setSelectedDpd('ALL');
    }
    setSelectedAction('ALL');
    setSelectedStatus('ALL');
    setSelectedTime('ALL');
    setSelectedActor('ALL');
  };

  // Export filtered logs to CSV
  const handleExportCsv = () => {
    const headers = ['Timestamp', 'DPD Wilayah', 'Tingkat', 'DPC (Kecamatan)', 'DPRt (Desa/Kelurahan)', 'Operator', 'NIK Kader', 'Nama Kader', 'Jenis Tindakan', 'Status Awal', 'Status Baru', 'Alasan/Keterangan'];
    const rows = filteredLogs.map((l) => [
      `"${l.timestamp}"`,
      `"${l.dpd}"`,
      `"${l.tingkat || '-'}"`,
      `"${l.dpc || '-'}"`,
      `"${l.dprt || '-'}"`,
      `"${l.actor || '-'}"`,
      `'${l.memberNik}`,
      `"${l.memberName}"`,
      `"${l.action}"`,
      `"${l.previousStatus || '-'}"`,
      `"${l.newStatus || '-'}"`,
      `"${(l.reason || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AUDIT_LOG_NASDEM_SULUT_${new Date().toISOString().substring(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  const getActionBadge = (action: AuditLog['action']) => {
    switch (action) {
      case 'STATUS_CHANGE':
        return {
          label: 'Mutasi Status',
          color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        };
      case 'CREATE':
        return {
          label: 'Kader Baru',
          color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        };
      case 'IMPORT_MASSAL':
        return {
          label: 'Import Excel',
          color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        };
      case 'UPDATE':
        return {
          label: 'Update Data',
          color: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        };
      case 'SELF_UPDATE':
        return {
          label: 'Update Mandiri',
          color: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        };
      case 'DELETE':
        return {
          label: 'Hapus Data',
          color: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        };
      case 'DELETE_REQUEST':
        return {
          label: 'Permohonan Hapus',
          color: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        };
      default:
        return {
          label: action,
          color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700',
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
        onClick={onClose}
      />

      {/* Slide-over Right Drawer Container */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-full sm:w-screen sm:max-w-2xl md:max-w-3xl lg:max-w-4xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-2xl flex flex-col h-dvh pt-safe-ios pb-safe transform transition-all ease-in-out duration-300 animate-in slide-in-from-right">
          {/* Compact Header (Hanya judul & tombol aksi agar layar HP tetap lega saat scroll) */}
          <div className="px-4 py-3 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md sticky top-0 z-10 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                  Riwayat Audit &amp; Mutasi
                </h3>
                <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
                  Rekam jejak setiap mutasi, soft-delete, operator, dan alasan operasional lapangan
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const next = !showMobileFilters;
                    setShowMobileFilters(next);
                    if (next) {
                      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer touch-manipulation ${
                    showMobileFilters || activeDropdownFilterCount > 0
                      ? 'bg-[#1A3282] text-white border-[#1A3282]'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Tampilkan / Sembunyikan Filter"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filter</span>
                  {activeDropdownFilterCount > 0 && (
                    <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#FDB813] text-slate-950 text-[10px] font-bold flex items-center justify-center">
                      {activeDropdownFilterCount}
                    </span>
                  )}
                </button>
                {session?.role === 'SUPER_ADMIN' && logs.length > 0 && (
                  <button
                    onClick={() => setShowConfirmClear(true)}
                    disabled={isClearing}
                    className="btn-white text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-lg cursor-pointer shadow-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                    title="Hapus Seluruh Riwayat Audit (Khusus Super Admin)"
                  >
                    <span className="sm:hidden">Hapus</span>
                    <span className="hidden sm:inline">Hapus Seluruh Riwayat</span>
                  </button>
                )}
                <button
                  onClick={handleExportCsv}
                  className="btn-white text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-lg cursor-pointer shadow-xs hover:border-emerald-400"
                  title="Ekspor Hasil Audit ke CSV/Excel"
                >
                  <span className="sm:hidden">CSV</span>
                  <span className="hidden sm:inline">Ekspor CSV</span>
                </button>
                <button
                  onClick={onClose}
                  className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Tutup Panel"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Dialog Konfirmasi Hapus Seluruh Riwayat Audit (Khusus Super Admin) */}
            {showConfirmClear && (
              <div className="mt-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 space-y-2.5 animate-in fade-in">
                <div>
                  <h4 className="text-xs font-bold text-rose-900 dark:text-rose-100">
                    Konfirmasi Penghapusan Seluruh Riwayat Audit
                  </h4>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5 leading-relaxed">
                    Tindakan ini akan menghapus permanen <strong>{logs.length} catatan log audit mutasi</strong> dari server database. Apakah Anda yakin ingin membersihkan seluruh riwayat audit?
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isClearing}
                    onClick={() => setShowConfirmClear(false)}
                    className="px-3 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={isClearing}
                    onClick={handleExecuteClearAll}
                    className="px-3 py-1 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {isClearing ? (
                      <span>Menghapus...</span>
                    ) : (
                      <span>Hapus Seluruhnya</span>
                    )}
                  </button>
                </div>
              </div>
            )}

            {clearSuccessMsg && (
              <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
                <span>{clearSuccessMsg}</span>
              </div>
            )}

            {clearErrorMsg && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                <span>{clearErrorMsg}</span>
              </div>
            )}
          </div>

          {/* Scrollable Body: Filter Panel ikut ter-scroll agar daftar riwayat lega di HP */}
          <div
            ref={scrollContainerRef}
            className="p-3.5 sm:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3"
          >
            {/* FILTER TOOLBAR SECTION (Ikut scroll & collapsible di HP) */}
            <div className="p-3 sm:p-4 rounded-xl bg-slate-50/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
              {/* Row 1: Search Input + Time Filter (Desktop inline, Mobile collapsible) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                {/* Search Bar */}
                <div className="sm:col-span-8 relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, NIK, operator, DPC, DPRt, atau alasan..."
                    className="w-full pl-8 pr-8 py-2 text-base sm:text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg placeholder-slate-400 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 touch-manipulation"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter Waktu (Tampil di desktop, di mobile masuk area collapsible) */}
                <div className={`sm:col-span-4 relative ${showMobileFilters ? 'block' : 'hidden sm:block'}`}>
                  <select
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value as TimeFilterType)}
                    className="w-full py-2 px-2.5 text-base sm:text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="ALL">Semua Waktu</option>
                    <option value="TODAY">Hari Ini (24 Jam)</option>
                    <option value="7DAYS">7 Hari Terakhir</option>
                    <option value="30DAYS">30 Hari Terakhir</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Dropdown Filters (Collapsible di HP, selalu tampil di desktop) */}
              <div className={`${showMobileFilters ? 'grid' : 'hidden sm:grid'} grid-cols-2 sm:grid-cols-4 gap-2 pt-1`}>
                {/* 1. DPD Filter */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Wilayah DPD
                  </label>
                  <select
                    value={selectedDpd}
                    onChange={(e) => setSelectedDpd(e.target.value)}
                    disabled={Boolean(session && session.role !== 'SUPER_ADMIN' && session.dpdAccess && session.dpdAccess !== 'ALL')}
                    className="w-full py-1.5 px-2 text-base sm:text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer disabled:opacity-75"
                  >
                    <option value="ALL">Semua Wilayah (15 DPD)</option>
                    {SULUT_REGIONS.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Action Filter */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Jenis Tindakan
                  </label>
                  <select
                    value={selectedAction}
                    onChange={(e) => setSelectedAction(e.target.value as ActionFilterType)}
                    className="w-full py-1.5 px-2 text-base sm:text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="ALL">Semua Tindakan</option>
                    <option value="STATUS_CHANGE">Mutasi Status</option>
                    <option value="CREATE">Kader Baru</option>
                    <option value="IMPORT_MASSAL">Import Excel Massal</option>
                    <option value="UPDATE">Pembaruan Data</option>
                    <option value="DELETE">Penghapusan Data</option>
                    <option value="DELETE_REQUEST">Permohonan Hapus</option>
                  </select>
                </div>

                {/* 3. Status Filter */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Status Kader
                  </label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full py-1.5 px-2 text-base sm:text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Non-Aktif (Pindah Partai/Mundur)">Pindah Partai / Mundur</option>
                    <option value="Non-Aktif (Pindah Domisili)">Pindah Domisili</option>
                    <option value="Non-Aktif (Meninggal)">Meninggal Dunia</option>
                    <option value="Non-Aktif (Ganda/Duplikat)">Duplikat / Ganda</option>
                  </select>
                </div>

                {/* 4. Operator Filter */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Operator / Aktor
                  </label>
                  <select
                    value={selectedActor}
                    onChange={(e) => setSelectedActor(e.target.value)}
                    className="w-full py-1.5 px-2 text-base sm:text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="ALL">Semua Operator</option>
                    {uniqueActors.map((actor) => (
                      <option key={actor} value={actor}>
                        {actor}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status Bar & Reset Button */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Menampilkan <strong className="text-blue-600 dark:text-blue-400 font-mono">{filteredLogs.length}</strong> dari {logs.length} catatan
                  </span>
                  {hasActiveFilter && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300/50">
                      Filter Aktif
                    </span>
                  )}
                </div>

                {hasActiveFilter && (
                  <button
                    onClick={resetAllFilters}
                    className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 font-semibold cursor-pointer hover:underline"
                  >
                    <span>Reset Semua Filter</span>
                  </button>
                )}
              </div>
            </div>
            {filteredLogs.length === 0 ? (
              <div className="text-center py-16 space-y-3 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                    Tidak Ada Catatan Audit yang Cocok
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    Kriteria filter yang Anda terapkan tidak menemukan catatan riwayat. Silakan ubah filter atau reset.
                  </p>
                </div>
                {hasActiveFilter && (
                  <button
                    onClick={resetAllFilters}
                    className="btn-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : (
              filteredLogs.map((log) => {
                const actionBadge = getActionBadge(log.action);
                const isExpanded = expandedLogId === log.id;
                const detail = detailCache[log.id];
                const isLoadingThis = loadingDetailId === log.id;
                const errThis = detailError[log.id];
                const qItem = detailItemSearch.trim().toLowerCase();
                const visibleItems = detail
                  ? detail.items.filter((it) => {
                      if (!qItem) return true;
                      return (
                        it.nama.toLowerCase().includes(qItem) ||
                        it.nik.toLowerCase().includes(qItem) ||
                        it.jabatan.toLowerCase().includes(qItem) ||
                        it.dpc.toLowerCase().includes(qItem) ||
                        it.dprt.toLowerCase().includes(qItem)
                      );
                    })
                  : [];

                const firstDpd = detail?.summary?.dpds?.[0] || (log.dpd && log.dpd !== 'Sulawesi Utara' ? log.dpd : undefined);
                const firstDpc = detail?.summary?.dpcs?.[0] || (log.dpc && log.dpc !== '-' ? log.dpc : undefined);
                const rawLevel = detail?.summary?.levels?.[0] || log.tingkat;
                const navLevel: 'DPW' | 'DPD' | 'DPC' | 'DPRt' | undefined =
                  rawLevel === 'DPW' || rawLevel === 'DPD' || rawLevel === 'DPC' || rawLevel === 'DPRt'
                    ? rawLevel
                    : firstDpc
                    ? 'DPC'
                    : firstDpd
                    ? 'DPD'
                    : undefined;

                return (
                  <div
                    key={log.id}
                    className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/80 hover:bg-white dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/90 text-xs space-y-2.5 transition-all shadow-xs hover:shadow-md"
                  >
                    {/* Top Row: Timestamp, Wilayah (DPD/Tingkat/DPC/DPRt), Operator, Action Badge */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{log.timestamp} WITA</span>
                        <span>·</span>
                        <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold text-blue-700 dark:text-blue-300">
                          {log.dpd}
                        </span>
                        {log.tingkat && (
                          <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200">
                            {log.tingkat}
                          </span>
                        )}
                        {log.dpc && log.dpc !== '-' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 font-semibold text-emerald-700 dark:text-emerald-300">
                            Kec. {log.dpc}
                          </span>
                        )}
                        {log.dprt && log.dprt !== '-' && (
                          <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/60 font-semibold text-amber-800 dark:text-amber-300">
                            Desa/Kel {log.dprt}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Action Badge */}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${actionBadge.color}`}
                        >
                          <span>{actionBadge.label}</span>
                        </span>

                        {/* Operator */}
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Oleh: <strong className="text-slate-800 dark:text-slate-200">{log.actor || 'Sistem'}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Middle Row: Member Info & Status Mutation */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {log.memberName}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono ml-2">
                          NIK: {log.memberNik}
                        </span>
                      </div>

                      {log.previousStatus && log.newStatus && (
                        <div className="flex items-center gap-1.5 text-[11px] font-mono shrink-0 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-slate-800">
                          <span className="text-emerald-700 dark:text-emerald-400 line-through opacity-75">
                            {log.previousStatus}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="text-rose-600 dark:text-rose-400 font-bold">
                            {log.newStatus}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Bottom Row: Reason Statement & Tombol Lihat Detail/Hasil */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-1">
                      {log.reason ? (
                        <div className="flex-1 text-[11px] text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800/80">
                          <span className="text-slate-500 font-semibold mr-1.5 uppercase text-[10px] tracking-wider">
                            Alasan:
                          </span>
                          <span className="italic">{log.reason}</span>
                        </div>
                      ) : (
                        <div />
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleDetail(log.id)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer shrink-0 ${
                          isExpanded
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                            : 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                        }`}
                      >
                        {isLoadingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isExpanded ? 'Tutup Detail' : 'Lihat Detail & Hasil'}
                          {typeof log.itemCount === 'number' && log.itemCount > 0 ? ` (${log.itemCount})` : ''}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Panel Expand Detail Wilayah & Hasil Aksi Pengurus */}
                    {isExpanded && (
                      <div className="mt-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 animate-in fade-in">
                        {isLoadingThis ? (
                          <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                            <span>Memuat rincian wilayah &amp; hasil input...</span>
                          </div>
                        ) : errThis ? (
                          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                            {errThis}
                          </div>
                        ) : detail ? (
                          <>
                            {/* Ringkasan Wilayah Terdampak + Tombol Buka Struktur Wilayah */}
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                                  <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                  <span>Detail Wilayah yang Diinput / Diubah</span>
                                </div>
                                {onNavigateToTerritory && firstDpd && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToTerritory(firstDpd, firstDpc, navLevel)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 text-[10.5px] font-bold cursor-pointer"
                                  >
                                    <span>Buka Struktur Wilayah &raquo;</span>
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                                <div className="p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">
                                    Tingkat / DPD
                                  </span>
                                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    {detail.summary.levels.length > 0 ? detail.summary.levels.join(', ') : (log.tingkat || '-')} ·{' '}
                                    {detail.summary.dpds.length > 0 ? detail.summary.dpds.join(', ') : log.dpd}
                                  </span>
                                </div>
                                <div className="p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">
                                    DPC (Kecamatan)
                                  </span>
                                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                                    {detail.summary.dpcs.length > 0 ? detail.summary.dpcs.join(', ') : (log.dpc || '-')}
                                  </span>
                                </div>
                                <div className="p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                                  <span className="text-[9.5px] font-bold uppercase text-slate-400 block">
                                    DPRt (Desa / Kelurahan)
                                  </span>
                                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                                    {detail.summary.dprts.length > 0 ? detail.summary.dprts.join(', ') : (log.dprt || '-')}
                                  </span>
                                </div>
                              </div>

                              {detail.note && (
                                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 italic pt-1">
                                  Catatan: {detail.note}
                                </div>
                              )}
                            </div>

                            {/* Perubahan Field (Diff) jika Update Data */}
                            {detail.changes.length > 0 && (
                              <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                                <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                                  Perubahan Data ({detail.changes.length} kolom):
                                </div>
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                  {detail.changes.map((ch, idx) => (
                                    <div key={idx} className="py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                                        {ch.label}
                                      </span>
                                      <span className="font-mono">
                                        <span className="text-slate-400 line-through mr-1.5">{ch.before}</span>
                                        <span className="text-slate-400 mr-1.5">→</span>
                                        <span className="font-bold text-blue-700 dark:text-blue-300">{ch.after}</span>
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Daftar Anggota / Jabatan Hasil Aksi Pengurus */}
                            {detail.items.length > 0 && (
                              <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                                <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                                    Daftar Hasil ({detail.totalItems} data{detail.truncated ? `, tampil ${detail.items.length}` : ''})
                                  </span>
                                  {detail.items.length > 5 && (
                                    <input
                                      type="text"
                                      value={detailItemSearch}
                                      onChange={(e) => setDetailItemSearch(e.target.value)}
                                      placeholder="Filter nama, jabatan, DPC, DPRt..."
                                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] w-full sm:w-56"
                                    />
                                  )}
                                </div>

                                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                  {visibleItems.map((it, idx) => (
                                    <div
                                      key={`${it.nik}-${it.jabatan}-${idx}`}
                                      className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                    >
                                      <div className="min-w-0 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="font-mono text-slate-400">{idx + 1}.</span>
                                          <span className="font-bold text-slate-900 dark:text-white">
                                            {it.nama}
                                          </span>
                                          <span className="font-mono text-[10px] text-slate-500">
                                            ({it.nik})
                                          </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-300">
                                          <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 font-bold">
                                            {it.tingkat}
                                          </span>
                                          <span className="font-semibold">{it.jabatan}</span>
                                          {(it.dpc && it.dpc !== '-') || (it.dprt && it.dprt !== '-') ? (
                                            <span className="text-slate-500 dark:text-slate-400">
                                              · {it.dpc && it.dpc !== '-' ? `Kec. ${it.dpc}` : ''}
                                              {it.dprt && it.dprt !== '-' ? ` · Desa/Kel ${it.dprt}` : ''}
                                            </span>
                                          ) : null}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                                          {it.status}
                                        </span>
                                        {onOpenMemberDetail && it.existsInDb !== false && it.nik && it.nik !== '-' && (
                                          <button
                                            type="button"
                                            disabled={loadingMemberNik === it.nik}
                                            onClick={() => handleOpenProfile(it.nik)}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 text-[10px] font-bold cursor-pointer"
                                          >
                                            {loadingMemberNik === it.nik ? (
                                              <Loader2 className="w-3 h-3 animate-spin" />
                                            ) : (
                                              <UserCheck className="w-3 h-3" />
                                            )}
                                            <span>Lihat Profil</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Compact Footer */}
          <div className="flex justify-between items-center px-4 py-2.5 sm:px-5 sm:py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 shrink-0">
            <span className="font-mono text-[11px] sm:text-xs">
              Total {filteredLogs.length} catatan ditampilkan
            </span>
            <button
              onClick={onClose}
              className="btn-white px-4 py-1.5 sm:px-5 sm:py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
