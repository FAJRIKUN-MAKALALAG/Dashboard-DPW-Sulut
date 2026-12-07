import React from 'react';

interface DppEktaConnectionBannerProps {
  activeSubTab: 'form' | 'pick_member' | 'card_viewer';
  setActiveSubTab: (tab: 'form' | 'pick_member' | 'card_viewer') => void;
  unregisteredCount: number;
}

export const DppEktaConnectionBanner: React.FC<DppEktaConnectionBannerProps> = ({
  activeSubTab,
  setActiveSubTab,
  unregisteredCount,
}) => {
  return (
    <div className="space-y-3">
      <div className="px-4 py-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
          Pendaftaran Anggota &amp; Penerbitan e-KTA
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveSubTab('form')}
          className={`px-3.5 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-bold text-center cursor-pointer transition-all ${
            activeSubTab === 'form'
              ? 'bg-[#1A3282] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          1. Daftar Anggota Baru
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('pick_member')}
          className={`px-3.5 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-bold text-center cursor-pointer transition-all ${
            activeSubTab === 'pick_member'
              ? 'bg-[#1A3282] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          2. Anggota yang Belum Ada e-KTA ({unregisteredCount})
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('card_viewer')}
          className={`px-3.5 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-bold text-center cursor-pointer transition-all ${
            activeSubTab === 'card_viewer'
              ? 'bg-[#1A3282] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          3. Lihat Kartu e-KTA
        </button>
      </div>
    </div>
  );
};
