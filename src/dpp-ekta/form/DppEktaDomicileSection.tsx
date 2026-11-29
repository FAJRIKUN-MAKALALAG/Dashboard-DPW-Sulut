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
  nomorHP: string;
  setNomorHP: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  cleanNik: string;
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
  nomorHP,
  setNomorHP,
  email,
  setEmail,
  cleanNik,
  availableSubdistricts,
  availableVillages,
  isDpdLocked = false,
  isDpcLocked = false,
  isDprtLocked = false,
}) => {
  const isAnyLocked = isDpdLocked || isDpcLocked || isDprtLocked;
  const hasLockedDpcInList = availableSubdistricts.some((s) => isDpcMatch(s.name, dpc));
  const hasLockedDprtInList = availableVillages.some((v) => isDprtMatch(v, dprt));

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            Wilayah Domisili Sulawesi Utara &amp; Kontak
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Tentukan wilayah kepengurusan DPD/DPC/DPRt serta alamat domisili dan kontak anggota.
          </p>
        </div>
        {isAnyLocked && (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold">
            Wilayah Dibatasi Sesuai Tingkatan Akun
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1">
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Kabupaten / Kota (DPD) *
            </label>
            {isDpdLocked && (
              <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400">
                Terkunci
              </span>
            )}
          </div>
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
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            {SULUT_REGIONS.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1">
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Kecamatan (DPC) *
            </label>
            {isDpcLocked && (
              <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400">
                Terkunci
              </span>
            )}
          </div>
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
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            {dpc && !hasLockedDpcInList && (
              <option value={dpc}>{dpc}</option>
            )}
            {availableSubdistricts.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1">
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Kelurahan / Desa (DPRt) *
            </label>
            {isDprtLocked && (
              <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400">
                Terkunci
              </span>
            )}
          </div>
          <select
            value={dprt}
            disabled={isDprtLocked}
            onChange={(e) => {
              if (isDprtLocked) return;
              setDprt(e.target.value);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-600 dark:disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            <option value="">-- Pilih Kelurahan / Desa --</option>
            {dprt && !hasLockedDprtInList && (
              <option value={dprt}>{dprt}</option>
            )}
            {availableVillages.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        <div className="sm:col-span-8 space-y-1">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Alamat Domisili Lengkap *
          </label>
          <input
            type="text"
            value={alamatLengkap}
            onChange={(e) => setAlamatLengkap(e.target.value)}
            placeholder="Nama jalan, lingkungan/jaga, kelurahan, kecamatan"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="sm:col-span-4 space-y-1">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
            RT / RW <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">(Opsional)</span>
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={999}
              value={rtNumber}
              onChange={(e) => setRtNumber(e.target.value)}
              placeholder="RT"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-center text-slate-900 dark:text-white"
            />
            <span className="text-xs text-slate-400">/</span>
            <input
              type="number"
              min={0}
              max={999}
              value={rwNumber}
              onChange={(e) => setRwNumber(e.target.value)}
              placeholder="RW"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-center text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Nomor HP / WhatsApp <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">(Opsional)</span>
          </label>
          <input
            type="tel"
            value={nomorHP}
            onChange={(e) => setNomorHP(e.target.value)}
            placeholder="0812xxxxxxxx"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Email (Kosongkan untuk Otomatis)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={cleanNik ? `ektasulut${cleanNik}@gmail.com` : 'Otomatis tanpa OTP'}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
        </div>
      </div>
    </div>
  );
};
