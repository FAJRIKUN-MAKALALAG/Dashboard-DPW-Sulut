import React, { useCallback, useEffect, useState } from 'react';
import { AdminPanelService, AdminPanelTelemetry } from '../services/adminPanelService';
import { AdminPanelHeroAndSessions } from './admin-panel/AdminPanelHeroAndSessions';
import { AdminPanelMembersAndTerritory } from './admin-panel/AdminPanelMembersAndTerritory';
import { AdminPanelRecordsAndTables } from './admin-panel/AdminPanelRecordsAndTables';
import { AdminPanelDppConnectionCard } from './admin-panel/AdminPanelDppConnectionCard';

type PollIntervalOption = 5000 | 10000 | 30000 | 0;

const fmtTime = (date: Date | null): string => {
  if (!date) return '—';
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
};

export const AdminPanelPage: React.FC = () => {
  const [data, setData] = useState<AdminPanelTelemetry | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [pollIntervalMs, setPollIntervalMs] = useState<PollIntervalOption>(10000);
  const [isDpdExpanded, setIsDpdExpanded] = useState<boolean>(true);

  const fetchTelemetry = useCallback(async (fresh = false) => {
    setIsRefreshing(true);
    try {
      const res = await AdminPanelService.getTelemetry(fresh);
      setData(res);
      setError(null);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat telemetri real-time.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry(false);
  }, [fetchTelemetry]);

  useEffect(() => {
    if (pollIntervalMs <= 0) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) fetchTelemetry(false);
    }, pollIntervalMs);

    const handleVisibility = () => {
      if (!document.hidden) fetchTelemetry(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [pollIntervalMs, fetchTelemetry]);

  if (isLoading && !data) {
    return (
      <div className="space-y-5">
        <div className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-44 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const isPaused = pollIntervalMs === 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#1A3282] text-white dark:bg-[#21409A] uppercase tracking-wider font-mono">
                SUPER ADMIN
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase font-mono border ${
                  isPaused
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPaused ? 'bg-slate-400' : 'bg-emerald-500 animate-pulse'
                  }`}
                />
                {isPaused ? 'JEDA' : 'LIVE'}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-heading font-bold text-slate-900 dark:text-white tracking-tight">
              Panel Admin — Telemetri Real-Time
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pantauan angka real-time sesi login, kader, wilayah DPD &amp; pencatatan sistem (non-keuangan).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <span
            className="text-[11px] text-slate-500 dark:text-slate-400 font-mono px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70"
            data-tabular="true"
          >
            Update: {fmtTime(lastUpdated)}
          </span>

          <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200/80 dark:border-slate-700">
            {(
              [
                { value: 5000, label: '5d' },
                { value: 10000, label: '10d' },
                { value: 30000, label: '30d' },
                { value: 0, label: 'Jeda' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPollIntervalMs(opt.value)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  pollIntervalMs === opt.value
                    ? 'bg-[#1A3282] text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchTelemetry(true)}
            disabled={isRefreshing}
            className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1A3282] hover:bg-[#21409A] text-white transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
          >
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
          <span>Pembaruan sementara tertunda: {error}</span>
          <button
            type="button"
            onClick={() => fetchTelemetry(true)}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            Coba lagi
          </button>
        </div>
      )}

      <AdminPanelHeroAndSessions data={data} />
      <AdminPanelMembersAndTerritory
        data={data}
        isDpdExpanded={isDpdExpanded}
        onToggleDpdExpanded={() => setIsDpdExpanded((prev) => !prev)}
      />
      <AdminPanelRecordsAndTables data={data} />
      <AdminPanelDppConnectionCard />
    </div>
  );
};
