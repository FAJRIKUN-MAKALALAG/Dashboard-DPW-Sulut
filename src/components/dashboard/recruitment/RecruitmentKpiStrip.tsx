import React from 'react';
import { GrowthAnalytics, GrowthPeriod, formatDisplayDate } from '../../../utils/growthUtils';

interface RecruitmentKpiStripProps {
  growthAnalytics: GrowthAnalytics;
  growthPeriod: GrowthPeriod;
  setGrowthPeriod: (period: GrowthPeriod) => void;
  pinnedDate?: string;
  setPinnedDate: (date?: string) => void;
  filterRecruiter?: string;
  setFilterRecruiter: (recruiter?: string) => void;
  growthViewTab: 'territory' | 'recruiters';
  setGrowthViewTab: (tab: 'territory' | 'recruiters') => void;
  canFilterTerritory: boolean;
  growthDpdFilter?: string;
  setGrowthDpdFilter?: (dpd: string) => void;
  topDpd: { label: string; total: number } | null;
  onOpenTopDpd: (dpdLabel: string) => void;
}

export const RecruitmentKpiStrip: React.FC<RecruitmentKpiStripProps> = ({
  growthAnalytics,
  growthPeriod,
  setGrowthPeriod,
  pinnedDate,
  setPinnedDate,
  filterRecruiter,
  setFilterRecruiter,
  growthViewTab,
  setGrowthViewTab,
  canFilterTerritory,
  growthDpdFilter,
  setGrowthDpdFilter,
  topDpd,
  onOpenTopDpd,
}) => {
  const showActiveFilterChip = Boolean(
    pinnedDate || filterRecruiter || (canFilterTerritory && growthDpdFilter && growthDpdFilter !== 'ALL')
  );

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {/* Card 1: Hari Ini */}
        <div
          onClick={() => {
            setGrowthPeriod('today');
            setPinnedDate(undefined);
          }}
          className={`p-3 sm:p-4 rounded-xl border transition-all cursor-pointer ${
            growthPeriod === 'today' && !pinnedDate
              ? 'bg-slate-50 dark:bg-slate-800/60 border-[#1A3282] dark:border-[#21409A] ring-1 ring-[#1A3282]/15'
              : 'bg-white dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate uppercase tracking-wider">
              Hari Ini
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl md:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            +{growthAnalytics.todayCount}
          </div>
          <p className="hidden sm:block text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            Anggota baru tervalidasi hari ini
          </p>
        </div>

        {/* Card 2: Total Periode */}
        <div
          onClick={() => {
            setGrowthPeriod('30days');
            setPinnedDate(undefined);
          }}
          className={`p-3 sm:p-4 rounded-xl border transition-all cursor-pointer ${
            growthPeriod === '30days' && !pinnedDate
              ? 'bg-slate-50 dark:bg-slate-800/60 border-[#1A3282] dark:border-[#21409A] ring-1 ring-[#1A3282]/15'
              : 'bg-white dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate uppercase tracking-wider">
              Total Periode
            </span>
          </div>
          <div className="text-xl sm:text-2xl md:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            +{growthAnalytics.totalNew}
          </div>
          <p className="hidden sm:block text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            Periode: {growthAnalytics.periodLabel}
          </p>
        </div>

        {/* Card 3: Kader Bergerak */}
        <div
          onClick={() => setGrowthViewTab('recruiters')}
          className={`p-3 sm:p-4 rounded-xl border transition-all cursor-pointer ${
            growthViewTab === 'recruiters'
              ? 'bg-slate-50 dark:bg-slate-800/60 border-[#1A3282] dark:border-[#21409A] ring-1 ring-[#1A3282]/15'
              : 'bg-white dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate uppercase tracking-wider">
              Kader Bergerak
            </span>
          </div>
          <div className="text-xl sm:text-2xl md:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            {growthAnalytics.activeRecruitersCount}
            <span className="text-xs sm:text-sm font-medium text-slate-400 ml-1.5 font-sans">Kader</span>
          </div>
          <p className="hidden sm:block text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            Penggerak aktif di lapangan
          </p>
        </div>

        {/* Card 4: Daerah Tertinggi */}
        <div
          onClick={() => {
            if (topDpd) {
              onOpenTopDpd(topDpd.label);
            }
          }}
          className="p-3 sm:p-4 rounded-xl border bg-white dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate uppercase tracking-wider">
                Daerah Tertinggi
              </span>
              <span className="text-xs text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0">&raquo;</span>
            </div>
            <div
              className="text-xs sm:text-sm md:text-base font-bold text-slate-900 dark:text-white truncate"
              title={topDpd ? topDpd.label : 'Belum ada data'}
            >
              {topDpd ? topDpd.label : '-'}
            </div>
          </div>
          <p className="text-[11px] sm:text-xs font-mono font-bold text-[#9E6706] dark:text-[#FDB813] mt-0.5 sm:mt-1">
            {topDpd ? `+${topDpd.total} Anggota Baru` : '0 Anggota'}
          </p>
        </div>
      </div>

      {showActiveFilterChip && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-2.5 rounded-xl text-xs gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-700 dark:text-slate-300">
              Filter Aktif:{' '}
              {growthDpdFilter && growthDpdFilter !== 'ALL' && (
                <span>
                  Wilayah <strong>{growthDpdFilter}</strong>
                </span>
              )}
              {growthDpdFilter && growthDpdFilter !== 'ALL' && (pinnedDate || filterRecruiter) && <span> · </span>}
              {pinnedDate && (
                <span>
                  Tanggal <strong>{formatDisplayDate(pinnedDate)}</strong>
                </span>
              )}
              {pinnedDate && filterRecruiter && <span> · </span>}
              {filterRecruiter && (
                <span>
                  Direkrut oleh: <strong>{filterRecruiter}</strong>
                </span>
              )}{' '}
              ({growthAnalytics.totalNew} anggota baru)
            </span>
          </div>
          <button
            onClick={() => {
              setPinnedDate(undefined);
              setFilterRecruiter(undefined);
              if (setGrowthDpdFilter) setGrowthDpdFilter('ALL');
            }}
            className="text-slate-900 dark:text-white hover:underline font-semibold cursor-pointer shrink-0 self-end sm:self-auto"
          >
            Reset Semua Filter
          </button>
        </div>
      )}
    </>
  );
};
