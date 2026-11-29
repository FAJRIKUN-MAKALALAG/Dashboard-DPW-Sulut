import React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { DpcGrowthNode, GrowthAnalytics } from '../../../utils/growthUtils';

export interface Leaderboard15Item {
  key: string;
  name: string;
  label: string;
  zone: string;
  total: number;
  percentage: number;
  recruiters: { nama: string; jabatan: string; count: number }[];
  dpcsCount: number;
  totalOfficialDpcs: number;
  activeDpcsCount: number;
  nonDpcCount: number;
  officialDpcs: DpcGrowthNode[];
  dpcs: DpcGrowthNode[];
}

interface RecruitmentLeaderboardPanelProps {
  growthAnalytics: GrowthAnalytics;
  leaderboard15: Leaderboard15Item[];
  activeRegionsCount: number;
  growthViewTab: 'territory' | 'recruiters';
  setGrowthViewTab: (tab: 'territory' | 'recruiters') => void;
  expandedDpds: Record<string, boolean>;
  toggleDpdAccordion: (dpdName: string) => void;
  openDrilldownModalWithFocus: (
    dpd?: string,
    dpc?: string,
    dprt?: string,
    recruiter?: string
  ) => void;
  isSuperAdmin: boolean;
  hasAddMembers?: boolean;
  handleLoadTestScenario?: () => void;
}

export const RecruitmentLeaderboardPanel: React.FC<RecruitmentLeaderboardPanelProps> = ({
  growthAnalytics,
  leaderboard15,
  activeRegionsCount,
  growthViewTab,
  setGrowthViewTab,
  expandedDpds,
  toggleDpdAccordion,
  openDrilldownModalWithFocus,
  isSuperAdmin,
  hasAddMembers,
  handleLoadTestScenario,
}) => {
  return (
    <div className="xl:col-span-5 bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
      <div>
        {/* Tab Toggle Header */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 gap-2">
          <div className="flex p-0.5 bg-slate-200/70 dark:bg-slate-900 rounded-lg text-xs overflow-x-auto max-w-full">
            <button
              onClick={() => setGrowthViewTab('territory')}
              className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                growthViewTab === 'territory'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Peringkat 15 DPD</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono font-bold">
                {activeRegionsCount}/15
              </span>
            </button>
            <button
              onClick={() => setGrowthViewTab('recruiters')}
              className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                growthViewTab === 'recruiters'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Kader Perekrut</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono font-bold">
                {growthAnalytics.recruitersList.length}
              </span>
            </button>
          </div>

          {isSuperAdmin && hasAddMembers && handleLoadTestScenario && growthAnalytics.totalNew === 0 && (
            <button
              onClick={handleLoadTestScenario}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Contoh Data
            </button>
          )}
        </div>

        {/* TAB 1: PERINGKAT PENAMBAHAN 15 DPD */}
        {growthViewTab === 'territory' && (
          <div className="mt-3 space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {leaderboard15.map((item, idx) => {
              const isDpdExpanded = !!expandedDpds[item.name];
              const isTop = idx === 0 && item.total > 0;
              const hasData = item.total > 0;

              return (
                <div
                  key={item.key}
                  className={`rounded-lg border transition-all ${
                    hasData
                      ? isTop
                        ? 'bg-white dark:bg-slate-900 border-[#FDB813] dark:border-[#FDB813]/70 shadow-2xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      : 'bg-white/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/60 opacity-75'
                  }`}
                >
                  <div className="p-2.5 sm:p-3 flex items-center justify-between gap-2.5">
                    {/* Left Info */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                          hasData
                            ? isTop
                              ? 'bg-[#FDB813] text-slate-950 font-black'
                              : 'bg-[#1A3282] dark:bg-[#21409A] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h5 className="font-bold text-slate-900 dark:text-white text-xs truncate">
                            {item.label}
                          </h5>
                        </div>
                        {hasData ? (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                              {item.activeDpcsCount}/{item.totalOfficialDpcs}
                            </span>{' '}
                            Kec. aktif
                            {item.nonDpcCount > 0 && (
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                {' '}
                                · {item.nonDpcCount} Umum/DPD
                              </span>
                            )}
                            {item.recruiters.length > 0 &&
                              ` · ${item.recruiters[0].nama.split(',')[0]} (+${item.recruiters[0].count})`}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400">
                            0/{item.totalOfficialDpcs} Kec. · Belum ada penambahan
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Count & Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <span
                          className={`font-mono font-bold text-xs sm:text-sm tabular-nums ${
                            hasData ? 'text-slate-900 dark:text-white' : 'text-slate-400'
                          }`}
                        >
                          {hasData ? `+${item.total}` : '0'}
                        </span>
                        {hasData && (
                          <span className="block text-[9.5px] font-mono text-slate-400">
                            {item.percentage.toFixed(0)}%
                          </span>
                        )}
                      </div>

                      {hasData && item.totalOfficialDpcs > 0 ? (
                        <button
                          onClick={() => toggleDpdAccordion(item.name)}
                          className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-0.5 transition-colors cursor-pointer font-mono ${
                            isDpdExpanded
                              ? 'bg-[#1A3282] dark:bg-[#21409A] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                          title="Rincian per kecamatan resmi"
                        >
                          <span>
                            DPC {item.activeDpcsCount}/{item.totalOfficialDpcs}
                          </span>
                          {isDpdExpanded ? (
                            <ChevronDown className="w-2.5 h-2.5" />
                          ) : (
                            <ChevronRight className="w-2.5 h-2.5" />
                          )}
                        </button>
                      ) : (
                        <button
                          onClick={() => openDrilldownModalWithFocus(item.label)}
                          className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[10px] font-semibold text-slate-600 dark:text-slate-400 cursor-pointer"
                          title="Audit wilayah"
                        >
                          Audit
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Sub-List of Official DPCs */}
                  {isDpdExpanded && item.officialDpcs.length > 0 && (
                    <div className="px-3 pb-3 pt-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          <strong className="font-mono text-slate-700 dark:text-slate-200">
                            {item.activeDpcsCount}
                          </strong>{' '}
                          dari{' '}
                          <strong className="font-mono text-slate-700 dark:text-slate-200">
                            {item.totalOfficialDpcs}
                          </strong>{' '}
                          Kecamatan aktif
                          {item.totalOfficialDpcs - item.activeDpcsCount > 0 && (
                            <span className="text-slate-400">
                              {' '}
                              · {item.totalOfficialDpcs - item.activeDpcsCount} belum ada penambahan
                            </span>
                          )}
                        </span>
                        {item.nonDpcCount > 0 && (
                          <button
                            type="button"
                            onClick={() => openDrilldownModalWithFocus(item.label, 'Umum (DPD)')}
                            className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-mono font-bold hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer transition-colors"
                            title="Anggota di luar kecamatan spesifik (tingkat DPD / Umum / belum terpetakan)"
                          >
                            Tk. DPD / Umum: +{item.nonDpcCount}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {item.officialDpcs.map((dpcNode) => {
                          const isActiveDpc = dpcNode.count > 0;
                          return (
                            <div
                              key={dpcNode.name}
                              onClick={() => openDrilldownModalWithFocus(item.label, dpcNode.name)}
                              className={`p-2 rounded border transition-colors cursor-pointer flex items-center justify-between text-[11px] ${
                                isActiveDpc
                                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                                  : 'bg-slate-100/60 dark:bg-slate-900/40 border-dashed border-slate-200 dark:border-slate-800/80 text-slate-400 hover:border-slate-300'
                              }`}
                            >
                              <span
                                className={`truncate ${
                                  isActiveDpc
                                    ? 'font-semibold text-slate-700 dark:text-slate-300'
                                    : 'font-medium text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                Kec. {dpcNode.name}
                              </span>
                              <span
                                className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] shrink-0 ${
                                  isActiveDpc
                                    ? 'text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800'
                                    : 'text-slate-400 bg-slate-200/60 dark:bg-slate-800/60'
                                }`}
                              >
                                {isActiveDpc ? `+${dpcNode.count}` : '0'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: KINERJA KADER PEREKRUT */}
        {growthViewTab === 'recruiters' && (
          <div className="mt-3 space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {growthAnalytics.recruitersList.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
                <p className="text-xs">Belum ada kader penggerak tercatat pada filter ini.</p>
              </div>
            ) : (
              growthAnalytics.recruitersList.map((recruiter, idx) => (
                <div
                  key={recruiter.nama}
                  onClick={() =>
                    openDrilldownModalWithFocus(undefined, undefined, undefined, recruiter.nama)
                  }
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-400 bg-white dark:bg-slate-900 transition-all cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-md font-bold font-mono text-[11px] flex items-center justify-center shrink-0 ${
                          idx === 0
                            ? 'bg-[#FDB813] text-slate-950 font-black'
                            : 'bg-[#1A3282] dark:bg-[#21409A] text-white'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <div className="min-w-0">
                        <h5 className="font-bold text-slate-900 dark:text-white text-xs truncate">
                          {recruiter.nama}
                        </h5>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {recruiter.jabatan}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-bold font-mono text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 shrink-0">
                      +{recruiter.count}
                    </span>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap gap-1">
                    {recruiter.territories.slice(0, 2).map((t, tIdx) => (
                      <span
                        key={tIdx}
                        className="text-[10px] bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-800"
                      >
                        Kec. {t.dpc} (+{t.count})
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
        <span>{activeRegionsCount} dari 15 DPD Aktif</span>
        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
          Total: +{growthAnalytics.totalNew} Kader
        </span>
      </div>
    </div>
  );
};
