import React from 'react';
import {
  DPP_PENDIDIKAN_OPTIONS,
  DPP_STATUS_KAWIN_OPTIONS,
  DPP_GOL_DARAH_OPTIONS,
  DPP_SAYAP_OPTIONS,
} from '../dppEktaService';

interface DppEktaIdentitySectionProps {
  tempatLahir: string;
  setTempatLahir: (v: string) => void;
  tanggalLahir: string;
  setTanggalLahir: (v: string) => void;
  jenisKelamin: 'Laki-laki' | 'Perempuan' | '';
  setJenisKelamin: (v: 'Laki-laki' | 'Perempuan' | '') => void;
  golonganDarah: string;
  setGolonganDarah: (v: string) => void;
  statusPerkawinan: string;
  setStatusPerkawinan: (v: string) => void;
  agama: string;
  setAgama: (v: string) => void;
  pendidikan: string;
  setPendidikan: (v: string) => void;
  pekerjaan: string;
  setPekerjaan: (v: string) => void;
  sayap: string;
  setSayap: (v: string) => void;
}

export const DppEktaIdentitySection: React.FC<DppEktaIdentitySectionProps> = ({
  tempatLahir,
  setTempatLahir,
  tanggalLahir,
  setTanggalLahir,
  jenisKelamin,
  setJenisKelamin,
  golonganDarah,
  setGolonganDarah,
  statusPerkawinan,
  setStatusPerkawinan,
  agama,
  setAgama,
  pendidikan,
  setPendidikan,
  pekerjaan,
  setPekerjaan,
  sayap,
  setSayap,
}) => {
  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          2. Biodata Lengkap Anggota *
        </h4>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Tempat Lahir *
          </label>
          <input
            type="text"
            value={tempatLahir}
            onChange={(e) => setTempatLahir(e.target.value)}
            placeholder="Contoh: Manado"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Tanggal Lahir *
          </label>
          <input
            type="date"
            value={tanggalLahir}
            onChange={(e) => setTanggalLahir(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Jenis Kelamin *
          </label>
          <select
            value={jenisKelamin}
            onChange={(e) => setJenisKelamin(e.target.value as 'Laki-laki' | 'Perempuan' | '')}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            <option value="">-- Pilih Jenis Kelamin --</option>
            <option value="Laki-laki">Laki-Laki (L)</option>
            <option value="Perempuan">Perempuan (P)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Golongan Darah *
          </label>
          <select
            value={golonganDarah}
            onChange={(e) => setGolonganDarah(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            <option value="">-- Pilih Golongan Darah --</option>
            {DPP_GOL_DARAH_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g === '-' ? '- (Tidak Tertera di KTP / Tidak Tahu)' : `Golongan Darah ${g}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Status Perkawinan *
          </label>
          <select
            value={statusPerkawinan}
            onChange={(e) => setStatusPerkawinan(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            <option value="">-- Pilih Status --</option>
            {DPP_STATUS_KAWIN_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Agama *
          </label>
          <select
            value={agama}
            onChange={(e) => setAgama(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            <option value="">-- Pilih Agama --</option>
            <option value="Kristen Protestan">Kristen Protestan</option>
            <option value="Islam">Islam</option>
            <option value="Katolik">Katolik</option>
            <option value="Hindu">Hindu</option>
            <option value="Buddha">Buddha</option>
            <option value="Khonghucu">Khonghucu</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Pendidikan Terakhir *
          </label>
          <select
            value={pendidikan}
            onChange={(e) => setPendidikan(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            <option value="">-- Pilih Pendidikan --</option>
            {DPP_PENDIDIKAN_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Pekerjaan *
          </label>
          <input
            type="text"
            value={pekerjaan}
            onChange={(e) => setPekerjaan(e.target.value)}
            placeholder="Contoh: Wiraswasta / Petani / Pelajar"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
            Sayap Partai *
          </label>
          <select
            value={sayap}
            onChange={(e) => setSayap(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            <option value="">-- Pilih Sayap Partai --</option>
            {DPP_SAYAP_OPTIONS.map((opt) => (
              <option key={opt.value || 'NONE'} value={opt.value === '' ? 'NONE' : opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
