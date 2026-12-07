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
          3. Wilayah &amp; Alamat Domisili *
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
            onChange={(e) => {
              if (isDpdLocked) return;
              const val = e.target.value;
              setDpd(val);
              const reg = SULUT_REGIONS.find((r) => isDpdMatch(r.name, val));
              if (reg && reg.subdistricts[0]) {
                setDpc(reg.subdistricts[0].name);
                setDprt(reg.subdistricts[0].villages[0] || '');
              }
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
            onChange={(e) => {
              if (isDpcLocked) return;
              const val = e.target.value;
              setDpc(val);
              const sub = availableSubdistricts.find((s) => isDpcMatch(s.name, val));
              if (sub && sub.villages[0]) setDprt(sub.villages[0]);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
          >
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

      <div className="space-y-1.5">
        <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
          Alamat Lengkap *
        </label>
        <input
          type="text"
          value={alamatLengkap}
          onChange={(e) => setAlamatLengkap(e.target.value)}
          placeholder="Nama jalan, jaga / lingkungan, kelurahan"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          required
        />
      </div>
    </div>
  );
};
