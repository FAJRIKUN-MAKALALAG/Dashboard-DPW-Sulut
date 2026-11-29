import React from 'react';
import { DppConnectionStatus } from './dppEktaService';

interface DppEktaConnectionBannerProps {
  connStatus: DppConnectionStatus | null;
  checkingConn: boolean;
  onCheckStatus: () => void;
  activeSubTab: 'form' | 'pick_member' | 'card_viewer';
  setActiveSubTab: (tab: 'form' | 'pick_member' | 'card_viewer') => void;
  unregisteredCount: number;
}

export const DppEktaConnectionBanner: React.FC<DppEktaConnectionBannerProps> = ({
  connStatus,
  checkingConn,
  onCheckStatus,
  activeSubTab,
  setActiveSubTab,
  unregisteredCount,
}) => {
  return (
    <>
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Pendaftaran Anggota &amp; Penerbitan e-KTA Resmi DPP Partai NasDem
            </h3>
            {connStatus?.connected ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Terhubung ({connStatus.adminEmail})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                {checkingConn ? 'Memeriksa koneksi...' : 'Siap Menghubungkan'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Terpadu langsung dengan database anggota DPW Sulut, pencatatan kader perekrut &amp; ketua langsung, serta penerbitan e-KTA resmi di{' '}
            <span className="font-mono font-semibold text-[#1A3282] dark:text-blue-400">digital.partainasdem.id</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={onCheckStatus}
          disabled={checkingConn}
          className="px-3.5 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold self-start sm:self-auto cursor-pointer transition-colors shrink-0 disabled:opacity-60"
        >
          {checkingConn ? 'Memeriksa...' : 'Cek Koneksi DPP'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveSubTab('form')}
          className={`px-3.5 py-2.5 rounded-lg text-xs font-bold text-center cursor-pointer transition-all ${
            activeSubTab === 'form'
              ? 'bg-[#1A3282] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          1. Formulir Pendaftaran Anggota
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('pick_member')}
          className={`px-3.5 py-2.5 rounded-lg text-xs font-bold text-center cursor-pointer transition-all ${
            activeSubTab === 'pick_member'
              ? 'bg-[#1A3282] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          2. Terbitkan e-KTA Anggota Terdata ({unregisteredCount})
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('card_viewer')}
          className={`px-3.5 py-2.5 rounded-lg text-xs font-bold text-center cursor-pointer transition-all ${
            activeSubTab === 'card_viewer'
              ? 'bg-[#1A3282] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          3. Lihat &amp; Unduh Kartu e-KTA
        </button>
      </div>
    </>
  );
};
