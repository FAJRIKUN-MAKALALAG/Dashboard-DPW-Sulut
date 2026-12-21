import React from 'react';
import { SULUT_REGIONS } from '../../data/sulutRegions';
import { isDpdMatch, isDpcMatch, isDprtMatch } from '../../utils/structureReadinessUtils';

interface DppEktaDomicileSectionProps {
  dpd: string;
  setDpd: (v: string) => void;
  dpc: string;
  setDpc: (v: string) => void;
  dprt: string;
  setDprt: (v: string) => void;
  rtNumber: string;
  setRtNumber: (v: string) => void;
  rwNumber: string;
  setRwNumber: (v: string) => void;
  alamatLengkap: string;
  setAlamatLengkap: (v: string) => void;
  availableSubdistricts: { name: string; villages: string[] }[];
  availableVillages: string[];
  isDpdLocked?: boolean;
  isDpcLocked?: boolean;
  isDprtLocked?: boolean;
}

export const DppEktaDomicileSection: React.FC<DppEktaDomicileSectionProps> = ({
  dpd,
  setDpd,
  dpc,
  setDpc,
  dprt,
  setDprt,
  rtNumber,
  setRtNumber,
  rwNumber,
  setRwNumber,
  alamatLengkap,
  setAlamatLengkap,
  availableSubdistricts,
  availableVillages,
  isDpdLocked = false,
  isDpcLocked = false,
  isDprtLocked = false,
}) => {
  const hasLockedDpcInList = availableSubdistricts.some((s) => isDpcMatch(s.name, dpc));
  const hasLockedDprtInList = availableVillages.some((v) => isDprtMatch(v, dprt));

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          1. Wilayah Domisili &amp; Alamat *
        </h4>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            Kabupaten / Kota (DPD) *
          </label>
          <select
            value={dpd}
            disabled={isDpdLocked}
            required
            onChange={(e) => {
              if (isDpdLocked) return;
              const val = e.target.value;
              setDpd(val);
              if (!isDpcLocked) setDpc('');
              if (!isDprtLocked) setDprt('');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            {SULUT_REGIONS.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            Kecamatan (DPC) *
          </label>
          <select
            value={dpc}
            disabled={isDpcLocked}
            required
            onChange={(e) => {
              if (isDpcLocked) return;
              const val = e.target.value;
              setDpc(val);
              if (!isDprtLocked) setDprt('');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            <option value="">-- Pilih Kecamatan (DPC) --</option>
            {dpc && !hasLockedDpcInList && <option value={dpc}>{dpc}</option>}
            {availableSubdistricts.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            Kelurahan / Desa (DPRt) *
          </label>
          <select
            value={dprt}
            disabled={isDprtLocked}
            required
            onChange={(e) => {
              if (isDprtLocked) return;
              setDprt(e.target.value);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            <option value="">-- Pilih Kelurahan / Desa --</option>
            {dprt && !hasLockedDprtInList && <option value={dprt}>{dprt}</option>}
            {availableVillages.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
        <div className="md:col-span-4 space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            RT / RW *
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={999}
              value={rtNumber}
              onChange={(e) => setRtNumber(e.target.value)}
              placeholder="RT (cth: 001)"
              required
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-center text-slate-900 dark:text-white"
            />
            <span className="text-sm font-bold text-slate-400">/</span>
            <input
              type="number"
              min={0}
              max={999}
              value={rwNumber}
              onChange={(e) => setRwNumber(e.target.value)}
              placeholder="RW (cth: 002)"
              required
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-center text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="md:col-span-8 space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            Alamat Lengkap *
          </label>
          <input
            type="text"
            value={alamatLengkap}
            onChange={(e) => setAlamatLengkap(e.target.value)}
            placeholder="Ketik jalan, lingkungan/jaga/dusun, atau alamat domisili lengkap"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>
    </div>
  );
};
