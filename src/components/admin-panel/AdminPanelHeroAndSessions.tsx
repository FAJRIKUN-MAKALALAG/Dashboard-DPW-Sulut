import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AdminPanelTelemetry } from '../../services/adminPanelService';
import { AdminPanelOnlineUsersModal } from './AdminPanelOnlineUsersModal';

export const fmtNum = (val: number | undefined | null): string =>
  Number(val ?? 0).toLocaleString('id-ID');

const DB_RECORD_WARNING_THRESHOLD = 80_000;
const DB_RECORD_FULL_LIMIT = 100_000;

interface AdminPanelHeroAndSessionsProps {
  data: AdminPanelTelemetry | null;
}

export const AdminPanelHeroAndSessions: React.FC<AdminPanelHeroAndSessionsProps> = ({ data }) => {
  const [isDbInfoOpen, setIsDbInfoOpen] = useState(false);
  const [sessionModalMode, setSessionModalMode] = useState<'online' | 'today' | null>(null);
  const sessions = data?.sessions;
  const members = data?.members;
  const database = data?.database;

  useEffect(() => {
    if (!isDbInfoOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDbInfoOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDbInfoOpen]);

  const totalRecords = database?.totalRecordsNonFinance ?? 0;
  const dbStatus: 'full' | 'warning' | 'normal' =
    totalRecords >= DB_RECORD_FULL_LIMIT
      ? 'full'
      : totalRecords >= DB_RECORD_WARNING_THRESHOLD
        ? 'warning'
        : 'normal';
  const dbUsagePercent = Math.min(100, (totalRecords / DB_RECORD_FULL_LIMIT) * 100);
  const dbUsageLabel = dbUsagePercent.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const remainingToWarning = Math.max(0, DB_RECORD_WARNING_THRESHOLD - totalRecords);
  const remainingToLimit = Math.max(0, DB_RECORD_FULL_LIMIT - totalRecords);
  const warningMarkerPercent = (DB_RECORD_WARNING_THRESHOLD / DB_RECORD_FULL_LIMIT) * 100;

  const statusMeta =
    dbStatus === 'full'
      ? {
          label: 'Penuh',
          topBorder: 'border-t-rose-600 dark:border-t-rose-500',
          barColor: 'bg-rose-600 dark:bg-rose-500',
          pillClass:
            'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
        }
      : dbStatus === 'warning'
        ? {
            label: 'Warning',
            topBorder: 'border-t-amber-500 dark:border-t-amber-400',
            barColor: 'bg-amber-500 dark:bg-amber-400',
            pillClass:
              'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
          }
        : {
            label: 'Aman',
            topBorder: 'border-t-[#1A3282] dark:border-t-[#21409A]',
            barColor: 'bg-[#1A3282] dark:bg-blue-500',
            pillClass:
              'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
          };

  return (
    <>
      {/* 1. 4 Kartu Hero Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setSessionModalMode('online')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSessionModalMode('online');
            }
          }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-emerald-500 hover:border-emerald-500/60 dark:hover:border-emerald-400/60 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between cursor-pointer transition-colors text-left"
        >
          <div className="flex items-center justify-between gap-2 text-xs mb-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Sedang Login / Online
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 underline underline-offset-2">
                Lihat
              </span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
            </div>
          </div>
          <div
            className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white tracking-tight"
            data-tabular="true"
          >
            {fmtNum(sessions?.onlineNow)}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Aktif {sessions?.onlineWindowMinutes ?? 3} mnt terakhir ·{' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200" data-tabular="true">
              {fmtNum(sessions?.activeToday)}
            </span>{' '}
            hari ini
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-[#1A3282] dark:border-t-[#21409A] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="text-xs mb-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Total Keseluruhan Kader
            </span>
          </div>
          <div
            className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white tracking-tight"
            data-tabular="true"
          >
            {fmtNum(members?.total)}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200" data-tabular="true">
              {fmtNum(members?.aktif)}
            </span>{' '}
            Aktif ·{' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200" data-tabular="true">
              {fmtNum(members?.nonAktif)}
            </span>{' '}
            Non-Aktif
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-[#21409A] dark:border-t-blue-500 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="text-xs mb-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Anggota Biasa
            </span>
          </div>
          <div
            className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white tracking-tight"
            data-tabular="true"
          >
            {fmtNum(members?.anggotaBiasa)}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200" data-tabular="true">
              {fmtNum(members?.pengurus)}
            </span>{' '}
            Pengurus Struktural
          </p>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsDbInfoOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsDbInfoOpen(true);
            }
          }}
          className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-t-[3px] ${statusMeta.topBorder} hover:border-[#1A3282]/50 dark:hover:border-blue-500/50 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between cursor-pointer transition-colors text-left`}
        >
          <div className="flex items-center justify-between gap-2 text-xs mb-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-[11px]">
              Total Record Database
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${statusMeta.pillClass}`}
              >
                {statusMeta.label}
              </span>
              <span className="text-[10px] font-semibold text-[#1A3282] dark:text-blue-400 underline underline-offset-2">
                Info
              </span>
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span
              className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-white tracking-tight"
              data-tabular="true"
            >
              {fmtNum(totalRecords)}
            </span>
            <span className="text-xs font-mono text-slate-400 dark:text-slate-500" data-tabular="true">
              / {fmtNum(DB_RECORD_FULL_LIMIT)} ({dbUsageLabel}%)
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${statusMeta.barColor}`}
              style={{ width: `${dbUsagePercent}%` }}
            />
            <span
              className="absolute top-0 bottom-0 w-px bg-amber-400/90"
              style={{ left: `${warningMarkerPercent}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono" data-tabular="true">
            Warning: {fmtNum(DB_RECORD_WARNING_THRESHOLD)} · Limit: {fmtNum(DB_RECORD_FULL_LIMIT)}
          </p>
        </div>
      </div>

      {/* 2. Sesi & Akun Pengguna */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Sesi &amp; Akun Pengguna
          </h2>
          <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
            app_users · ≤ {sessions?.onlineWindowMinutes ?? 3} mnt
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {(
            [
              {
                label: 'Online Sekarang',
                val: sessions?.onlineNow,
                accent: 'text-emerald-600 dark:text-emerald-400',
                modalMode: 'online' as const,
                hoverClass: 'hover:border-emerald-500/60 dark:hover:border-emerald-400/60',
                cueClass: 'text-emerald-700 dark:text-emerald-400',
              },
              {
                label: 'Aktif Hari Ini',
                val: sessions?.activeToday,
                accent: 'text-[#1A3282] dark:text-blue-400',
                modalMode: 'today' as const,
                hoverClass: 'hover:border-[#1A3282]/50 dark:hover:border-blue-500/50',
                cueClass: 'text-[#1A3282] dark:text-blue-400',
              },
              { label: 'Total Akun', val: sessions?.totalAccounts },
              { label: 'Akun Aktif', val: sessions?.activeAccounts },
              { label: 'Akun Non-Aktif', val: sessions?.inactiveAccounts },
            ] as Array<{
              label: string;
              val: number | undefined;
              accent?: string;
              modalMode?: 'online' | 'today';
              hoverClass?: string;
              cueClass?: string;
            }>
          ).map((item) => {
            const clickable = Boolean(item.modalMode);
            return (
              <div
                key={item.label}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                onClick={item.modalMode ? () => setSessionModalMode(item.modalMode!) : undefined}
                onKeyDown={
                  item.modalMode
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSessionModalMode(item.modalMode!);
                        }
                      }
                    : undefined
                }
                className={`rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 ${
                  clickable ? `cursor-pointer transition-colors ${item.hoverClass || ''}` : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {item.label}
                  </span>
                  {clickable && (
                    <span className={`text-[10px] font-semibold underline underline-offset-2 ${item.cueClass || ''}`}>
                      Lihat
                    </span>
                  )}
                </div>
                <div
                  className={`mt-0.5 text-base sm:text-lg font-bold font-mono tracking-tight ${item.accent || 'text-slate-900 dark:text-white'}`}
                  data-tabular="true"
                >
                  {fmtNum(item.val)}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-1">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
            Sedang Online per Kategori Peran (Online / Total Akun)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(
              [
                { key: 'superAdmin', label: 'Super Admin' },
                { key: 'ketua', label: 'Ketua Wilayah' },
                { key: 'adminDelegasi', label: 'Admin Delegasi' },
                { key: 'pengurus', label: 'Pengurus' },
                { key: 'anggotaKhusus', label: 'Anggota / Khusus' },
              ] as const
            ).map((cat) => (
              <div
                key={cat.key}
                className="flex items-center justify-between rounded-xl px-3 py-2 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80"
              >
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                  {cat.label}
                </span>
                <span
                  className="text-xs font-bold font-mono text-slate-900 dark:text-white ml-2 shrink-0"
                  data-tabular="true"
                >
                  {fmtNum(sessions?.onlineByCategory[cat.key])} / {fmtNum(sessions?.accountsByCategory[cat.key])}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {isDbInfoOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setIsDbInfoOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="db-record-info-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3
                    id="db-record-info-title"
                    className="text-base font-heading font-bold text-slate-900 dark:text-white tracking-tight"
                  >
                    Informasi Total Record Database
                  </h3>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${statusMeta.pillClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ringkasan kapasitas penyimpanan operasional non-keuangan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDbInfoOpen(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5">
              <div className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Apa itu Total Record Database?
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Angka ini adalah gabungan seluruh baris data aktif pada 8 tabel inti operasional sistem: data kader,
                jabatan SK, slot struktur kepengurusan, akun pengguna, jejak audit, pengajuan hapus data, pesan live
                support chat, dan inventaris kantor (tidak termasuk tabel laporan keuangan).
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Status Kapasitas Saat Ini
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Terpakai
                  </div>
                  <div
                    className="text-base font-bold font-mono text-slate-900 dark:text-white mt-0.5"
                    data-tabular="true"
                  >
                    {fmtNum(totalRecords)}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400" data-tabular="true">
                    {dbUsageLabel}% dari limit
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Ambang Warning
                  </div>
                  <div
                    className="text-base font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5"
                    data-tabular="true"
                  >
                    {fmtNum(DB_RECORD_WARNING_THRESHOLD)}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400" data-tabular="true">
                    {totalRecords >= DB_RECORD_WARNING_THRESHOLD ? 'Terlewati' : `Sisa: ${fmtNum(remainingToWarning)}`}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Batas Penuh (Limit)
                  </div>
                  <div
                    className="text-base font-bold font-mono text-rose-600 dark:text-rose-400 mt-0.5"
                    data-tabular="true"
                  >
                    {fmtNum(DB_RECORD_FULL_LIMIT)}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400" data-tabular="true">
                    {totalRecords >= DB_RECORD_FULL_LIMIT ? 'Penuh' : `Sisa: ${fmtNum(remainingToLimit)}`}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Arti Status &amp; Tindakan
              </div>
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 px-3 py-2">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    Aman (&lt; {fmtNum(DB_RECORD_WARNING_THRESHOLD)} record):
                  </span>{' '}
                  Kapasitas database masih longgar dan performa sistem optimal.
                </div>
                <div className="rounded-lg border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/30 px-3 py-2">
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    Warning ({fmtNum(DB_RECORD_WARNING_THRESHOLD)} – {fmtNum(DB_RECORD_FULL_LIMIT - 1)} record):
                  </span>{' '}
                  Peringatan dini; mulai arsipkan log aktivitas/chat lama atau siapkan peningkatan kapasitas server.
                </div>
                <div className="rounded-lg border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/30 px-3 py-2">
                  <span className="font-semibold text-rose-700 dark:text-rose-300">
                    Penuh / Limit (≥ {fmtNum(DB_RECORD_FULL_LIMIT)} record):
                  </span>{' '}
                  Mencapai batas operasional sistem; lakukan arsip data lama atau upgrade kapasitas database.
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setIsDbInfoOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#1A3282] hover:bg-[#21409A] text-white transition-colors cursor-pointer shadow-2xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminPanelOnlineUsersModal
        isOpen={sessionModalMode !== null}
        mode={sessionModalMode ?? 'online'}
        onClose={() => setSessionModalMode(null)}
        totalCount={sessionModalMode === 'today' ? (sessions?.activeToday ?? 0) : (sessions?.onlineNow ?? 0)}
        onlineWindowMinutes={sessions?.onlineWindowMinutes ?? 3}
        groups={
          sessionModalMode === 'today'
            ? (sessions?.activeTodayByTerritory ?? [])
            : (sessions?.onlineByTerritory ?? [])
        }
      />
    </>
  );
};
