import React, { useMemo } from 'react';
import { UserSession } from '../../types';
import { GrowthAnalytics, GrowthPeriod } from '../../utils/growthUtils';
import { Growth15KabKotaChart } from './Growth15KabKotaChart';
import { SULUT_15_KABKOTA } from '../analytics/types';
import { SULUT_REGIONS } from '../../data/sulutRegions';
import { isDpdMatch } from '../../utils/structureReadinessUtils';
import { RecruitmentKpiStrip } from './recruitment/RecruitmentKpiStrip';
import {
  Leaderboard15Item,
  RecruitmentLeaderboardPanel,
} from './recruitment/RecruitmentLeaderboardPanel';

interface RecruitmentAnalyticsSectionProps {
  growthAnalytics: GrowthAnalytics;
  growthPeriod: GrowthPeriod;
  setGrowthPeriod: (period: GrowthPeriod) => void;
  pinnedDate?: string;
  setPinnedDate: (date?: string) => void;
  filterRecruiter?: string;
  setFilterRecruiter: (recruiter?: string) => void;
  growthViewTab: 'territory' | 'recruiters';
  setGrowthViewTab: (tab: 'territory' | 'recruiters') => void;
  expandedDpds: Record<string, boolean>;
  toggleDpdAccordion: (dpdName: string) => void;
  expandedDpcs: Record<string, boolean>;
  toggleDpcAccordion: (dpcKey: string) => void;
  openDrilldownModalWithFocus: (
    dpd?: string,
    dpc?: string,
    dprt?: string,
    recruiter?: string
  ) => void;
  handleLoadTestScenario?: () => void;
  session?: UserSession;
  selectedDpdFilter?: string;
  growthDpdFilter?: string;
  setGrowthDpdFilter?: (dpd: string) => void;
  onOpenTerritorialMatrix?: (dpd?: string, dpc?: string) => void;
  hasAddMembers?: boolean;
}

export const RecruitmentAnalyticsSection: React.FC<RecruitmentAnalyticsSectionProps> = ({
  growthAnalytics,
  growthPeriod,
  setGrowthPeriod,
  pinnedDate,
  setPinnedDate,
  filterRecruiter,
  setFilterRecruiter,
  growthViewTab,
  setGrowthViewTab,
  expandedDpds,
  toggleDpdAccordion,
  openDrilldownModalWithFocus,
  handleLoadTestScenario,
  session,
  selectedDpdFilter,
  growthDpdFilter,
  setGrowthDpdFilter,
  onOpenTerritorialMatrix,
  hasAddMembers,
}) => {
  const isSuperAdmin = !session || session.role === 'SUPER_ADMIN';
  const isDpwAdmin = session?.role === 'ADMIN_DPW';
  const canFilterTerritory = isSuperAdmin || isDpwAdmin;
  const isDpdScoped = session?.role === 'ADMIN_DPD';
  const isDpcScoped = session?.role === 'ADMIN_DPC';
  const isDprtScoped = session?.role === 'ADMIN_DPRT';

  // 15 Kab/Kota Data Calculation
  const bars15 = useMemo<Leaderboard15Item[]>(() => {
    return SULUT_15_KABKOTA.map((item) => {
      const matchedNode = growthAnalytics.territorialTree.find(
        (node) =>
          isDpdMatch(node.name, item.name) ||
          isDpdMatch(node.name, item.label)
      );
      const officialRegion = SULUT_REGIONS.find(
        (r) => isDpdMatch(r.name, item.name) || isDpdMatch(r.name, item.label)
      );
      const addedCount = matchedNode ? matchedNode.count : 0;
      const percentage =
        growthAnalytics.totalNew > 0
          ? (addedCount / growthAnalytics.totalNew) * 100
          : 0;

      const officialDpcs =
        matchedNode?.officialDpcs ??
        (officialRegion?.subdistricts || []).map((sub) => ({
          name: sub.name,
          count: 0,
          recruiters: [],
          dprts: [],
          isOfficial: true,
        }));
      const totalOfficialDpcs =
        matchedNode?.totalOfficialDpcs ??
        officialRegion?.subdistricts.length ??
        officialDpcs.length;
      const activeDpcsCount = matchedNode?.activeDpcsCount ?? 0;
      const nonDpcCount = matchedNode?.nonDpcCount ?? 0;

      return {
        key: item.key,
        name: item.name,
        label: item.label,
        zone: item.zone,
        total: addedCount,
        percentage,
        recruiters: matchedNode?.recruiters || [],
        dpcsCount: activeDpcsCount,
        totalOfficialDpcs,
        activeDpcsCount,
        nonDpcCount,
        officialDpcs,
        dpcs: matchedNode?.dpcs || [],
      };
    });
  }, [growthAnalytics.territorialTree, growthAnalytics.totalNew]);

  // Sorted leaderboard of 15 Kab/Kota (highest additions first)
  const leaderboard15 = useMemo(() => {
    return [...bars15].sort((a, b) => b.total - a.total);
  }, [bars15]);

  const topDpd = useMemo(() => {
    const active = leaderboard15.filter((b) => b.total > 0);
    return active.length > 0 ? active[0] : null;
  }, [leaderboard15]);

  const activeRegionsCount = useMemo(() => {
    return leaderboard15.filter((b) => b.total > 0).length;
  }, [leaderboard15]);

  // Hanya tampilkan section ini pada role SUPER_ADMIN dan ADMIN_DPW
  if (session && session.role !== 'SUPER_ADMIN' && session.role !== 'ADMIN_DPW') {
    return null;
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 md:p-6 shadow-2xs transition-colors space-y-4 sm:space-y-5">
      {/* 1. SECTION HEADER */}
      <div className="space-y-3 pb-3 sm:pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FDB813]/15 dark:bg-slate-800 border border-[#FDB813]/40 dark:border-slate-700 text-[10px] sm:text-[11px] font-bold text-[#9E6706] dark:text-[#FDB813] uppercase tracking-wider">
              <span>Analitik Rekrutmen Kader</span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="font-mono font-normal text-slate-600 dark:text-slate-400">15 DPD Se-Sulut</span>
            </div>

            <h3 className="text-base sm:text-lg md:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isDprtScoped
                ? `Monitoring Penambahan Anggota DPRt Desa ${session?.dprtAccess}`
                : isDpcScoped
                ? `Monitoring Penambahan Anggota DPC Kec. ${session?.dpcAccess}`
                : isDpdScoped
                ? `Monitoring Penambahan Anggota DPD ${session?.dpdAccess}`
                : growthDpdFilter && growthDpdFilter !== 'ALL'
                ? `Monitoring Penambahan Anggota ${growthDpdFilter}`
                : 'Monitoring Penambahan Anggota di 15 Kabupaten / Kota'}
            </h3>
            <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 max-w-3xl">
              Perbandingan laju penambahan anggota baru hasil rekrutmen kader lapangan dan peringkat keaktifan wilayah.
            </p>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canFilterTerritory && setGrowthDpdFilter && (
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs">
                <span className="text-slate-500 font-medium shrink-0">Wilayah:</span>
                <select
                  value={growthDpdFilter || 'ALL'}
                  onChange={(e) => setGrowthDpdFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer text-xs max-w-[160px] sm:max-w-[200px] truncate"
                >
                  <option value="ALL">Semua Daerah (15 DPD)</option>
                  {SULUT_REGIONS.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex p-0.5 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs overflow-x-auto max-w-full">
              {(
                [
                  { id: 'today', label: 'Hari Ini' },
                  { id: '7days', label: '7 Hari' },
                  { id: '30days', label: '30 Hari' },
                  { id: 'all', label: 'Semua' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setGrowthPeriod(tab.id);
                    setPinnedDate(undefined);
                  }}
                  className={`px-2.5 sm:px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    growthPeriod === tab.id && !pinnedDate
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {onOpenTerritorialMatrix && (
              <button
                onClick={() =>
                  onOpenTerritorialMatrix(
                    selectedDpdFilter !== 'ALL' ? selectedDpdFilter : 'Kabupaten Minahasa Selatan'
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                title="Buka Matriks Struktur Organisasi"
              >
                <span className="hidden sm:inline">Matriks Struktur</span>
                <span className="sm:hidden">Matriks</span>
              </button>
            )}

            <button
              onClick={() => openDrilldownModalWithFocus()}
              className="px-3 py-1.5 rounded-lg bg-[#1A3282] hover:bg-[#21409A] dark:bg-[#21409A] dark:hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-2xs transition-colors"
              title="Buka audit lengkap data anggota baru dalam modal"
            >
              Audit Lengkap
            </button>
          </div>
        </div>
      </div>

      {/* 2-3. KPI CARDS & ACTIVE FILTER CHIP */}
      <RecruitmentKpiStrip
        growthAnalytics={growthAnalytics}
        growthPeriod={growthPeriod}
        setGrowthPeriod={setGrowthPeriod}
        pinnedDate={pinnedDate}
        setPinnedDate={setPinnedDate}
        filterRecruiter={filterRecruiter}
        setFilterRecruiter={setFilterRecruiter}
        growthViewTab={growthViewTab}
        setGrowthViewTab={setGrowthViewTab}
        canFilterTerritory={canFilterTerritory}
        growthDpdFilter={growthDpdFilter}
        setGrowthDpdFilter={setGrowthDpdFilter}
        topDpd={topDpd}
        onOpenTopDpd={(dpdLabel) => openDrilldownModalWithFocus(dpdLabel)}
      />

      {/* 4. DESKTOP SIDE-BY-SIDE SPLIT VIEW: CHART (LEFT 7 COLS) + LEADERBOARD / RECRUITERS (RIGHT 5 COLS) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <Growth15KabKotaChart
            territorialTree={growthAnalytics.territorialTree}
            totalNew={growthAnalytics.totalNew}
            periodLabel={growthAnalytics.periodLabel}
            onSelectDpd={(dpdLabel) => openDrilldownModalWithFocus(dpdLabel)}
            onOpenAuditModal={() => openDrilldownModalWithFocus()}
          />
        </div>

        <RecruitmentLeaderboardPanel
          growthAnalytics={growthAnalytics}
          leaderboard15={leaderboard15}
          activeRegionsCount={activeRegionsCount}
          growthViewTab={growthViewTab}
          setGrowthViewTab={setGrowthViewTab}
          expandedDpds={expandedDpds}
          toggleDpdAccordion={toggleDpdAccordion}
          openDrilldownModalWithFocus={openDrilldownModalWithFocus}
          isSuperAdmin={isSuperAdmin}
          hasAddMembers={hasAddMembers}
          handleLoadTestScenario={handleLoadTestScenario}
        />
      </div>
    </div>
  );
};
