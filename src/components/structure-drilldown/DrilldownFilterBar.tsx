import React from 'react';
import { SULUT_REGIONS } from '../../data/sulutRegions';
import { UserSession } from '../../types';
import { DpdPimpinanCompliance } from '../../utils/structureReadinessUtils';

interface DrilldownFilterBarProps {
  session: UserSession;
  selectedLevel: 'ALL' | 'DPW' | 'DPD' | 'DPC' | 'DPRt';
  setSelectedLevel: (v: 'ALL' | 'DPW' | 'DPD' | 'DPC' | 'DPRt') => void;
  selectedDpd: string;
  setSelectedDpd: (v: string) => void;
  selectedJabatan: string;
  setSelectedJabatan: (v: string) => void;
  selectedSubOrg: 'ALL' | 'PIMPINAN' | 'PERTIMBANGAN' | 'PAKAR';
  setSelectedSubOrg: (v: 'ALL' | 'PIMPINAN' | 'PERTIMBANGAN' | 'PAKAR') => void;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  showVacantOnly: boolean;
  setShowVacantOnly: (v: boolean) => void;
  dpdScopedTotal: number;
  countDpw: number;
  countDpd: number;
  countDpc: number;
  countDprt: number;
  filteredCount: number;
  availableJabatanOptionsWithCount: { role: string; count: number }[];
  countOrganAll: number;
  countPimpinan: number;
  countPertimbangan: number;
  countPakar: number;
  dpdCompliance: DpdPimpinanCompliance | null;
}

export const DrilldownFilterBar: React.FC<DrilldownFilterBarProps> = ({
  session,
  selectedLevel,
  setSelectedLevel,
  selectedDpd,
  setSelectedDpd,
  selectedJabatan,
  setSelectedJabatan,
  selectedSubOrg,
  setSelectedSubOrg,
  searchTerm,
  setSearchTerm,
  showVacantOnly,
  setShowVacantOnly,
  dpdScopedTotal,
  countDpw,
  countDpd,
  countDpc,
  countDprt,
  filteredCount,
  availableJabatanOptionsWithCount,
  countOrganAll,
  countPimpinan,
  countPertimbangan,
  countPakar,
  dpdCompliance,
}) => {
  return (
    <>
      {/* Level Selector Badges & Dropdown Filters */}
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedLevel('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              selectedLevel === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Semua Tingkat ({dpdScopedTotal})
          </button>
          {(selectedDpd === 'ALL' || selectedDpd === 'Sulawesi Utara') && (
            <button
              onClick={() => setSelectedLevel('DPW')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                selectedLevel === 'DPW'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Tingkat DPW Sulut ({countDpw})
            </button>
          )}
          <button
            onClick={() => setSelectedLevel('DPD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              selectedLevel === 'DPD'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Tingkat DPD Kab/Kota ({countDpd})
          </button>
          <button
            onClick={() => setSelectedLevel('DPC')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              selectedLevel === 'DPC'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Tingkat DPC Kecamatan ({countDpc})
          </button>
          <button
            onClick={() => setSelectedLevel('DPRt')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              selectedLevel === 'DPRt'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Tingkat DPRt Desa/Kel ({countDprt})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {session.role === 'SUPER_ADMIN' && (
            <select
              value={selectedDpd}
              onChange={(e) => setSelectedDpd(e.target.value)}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-400"
            >
              <option value="ALL">Semua 15 Kab / Kota</option>
              {SULUT_REGIONS.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedJabatan}
            onChange={(e) => setSelectedJabatan(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-400 font-medium"
          >
            <option value="ALL">Semua Jabatan ({filteredCount})</option>
            {availableJabatanOptionsWithCount.map(({ role, count }) => (
              <option key={role} value={role}>
                {role} {count > 0 ? `(${count})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sub-Organ Filter */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs shrink-0">
        <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mr-1">
          Organ Struktur:
        </span>
        <button
          onClick={() => setSelectedSubOrg('ALL')}
          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-all ${
            selectedSubOrg === 'ALL'
              ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 font-bold shadow-2xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          Semua ({countOrganAll})
        </button>
        <button
          onClick={() => setSelectedSubOrg('PIMPINAN')}
          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-all ${
            selectedSubOrg === 'PIMPINAN'
              ? 'bg-blue-600 text-white font-bold shadow-2xs'
              : 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-blue-200 dark:border-blue-900'
          }`}
        >
          Dewan Pimpinan ({countPimpinan})
        </button>
        <button
          onClick={() => setSelectedSubOrg('PERTIMBANGAN')}
          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-all ${
            selectedSubOrg === 'PERTIMBANGAN'
              ? 'bg-amber-600 text-white font-bold shadow-2xs'
              : 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-amber-200 dark:border-amber-900'
          }`}
        >
          Dewan Pertimbangan ({countPertimbangan})
        </button>
        <button
          onClick={() => setSelectedSubOrg('PAKAR')}
          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-all ${
            selectedSubOrg === 'PAKAR'
              ? 'bg-purple-600 text-white font-bold shadow-2xs'
              : 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-purple-200 dark:border-purple-900'
          }`}
        >
          Dewan Pakar ({countPakar})
        </button>
      </div>

      {/* Sub-banner Kepatuhan Formasi DPD Bagian A */}
      {dpdCompliance && (
        <div className="px-4 py-2.5 bg-gradient-to-r from-amber-50 to-blue-50 dark:from-amber-950/30 dark:to-blue-950/30 border-b border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-100">
              Formasi DPD Bagian A:
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                dpdCompliance.isComplete
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200'
              }`}
            >
              {dpdCompliance.filledCount}/36 Terisi
            </span>
            {dpdCompliance.vacantCount > 0 && (
              <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                (Kurang {dpdCompliance.vacantCount} posisi lagi)
              </span>
            )}
          </div>

          {dpdCompliance.vacantCount > 0 && (
            <button
              type="button"
              onClick={() => setShowVacantOnly(!showVacantOnly)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                showVacantOnly
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-50'
              }`}
            >
              <span>
                {showVacantOnly
                  ? '✓ Tampilkan Semua Pengurus'
                  : `⚡ Buka ${dpdCompliance.vacantCount} Jabatan Belum Terisi`}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Search bar */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari nama pejabat, jabatan, nomor SK, kode referral, atau kelurahan..."
          className="w-full bg-transparent px-3.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 mr-2 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
    </>
  );
};
