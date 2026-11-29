import React from 'react';
import { DirectLeaderInfo } from '../../types';
import { resolveImageUrl } from '../../utils/imageUtils';
import { DPP_PENDIDIKAN_OPTIONS, DPP_STATUS_KAWIN_OPTIONS } from '../dppEktaService';

interface DppEktaStep4ReviewReferralProps {
  fotoProfilUrl: string;
  fotoKtpUrl: string;
  nik: string;
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  agama: string;
  statusPerkawinan: string;
  pendidikan: string;
  pekerjaan: string;
  dpd: string;
  dpc: string;
  dprt: string;
  alamatLengkap: string;
  rtNumber: string;
  rwNumber: string;
  nomorHP: string;
  email: string;
  saveToLocalMembers: boolean;
  setSaveToLocalMembers: (v: boolean) => void;
  referralCode?: string;
  setReferralCode?: (v: string) => void;
  validatingReferral?: boolean;
  referralError?: string | null;
  onValidateReferralCode?: (code?: string) => void;
  recruiterPreview?: {
    nama: string;
    jabatan: string;
    nik: string;
    kodeReferral?: string;
  } | null;
  ketuaPreview?: DirectLeaderInfo | null;
  onJumpToStep: (step: 1 | 2 | 3) => void;
}

export const DppEktaStep4ReviewReferral: React.FC<DppEktaStep4ReviewReferralProps> = ({
  fotoProfilUrl,
  fotoKtpUrl,
  nik,
  namaLengkap,
  tempatLahir,
  tanggalLahir,
  jenisKelamin,
  agama,
  statusPerkawinan,
  pendidikan,
  pekerjaan,
  dpd,
  dpc,
  dprt,
  alamatLengkap,
  rtNumber,
  rwNumber,
  nomorHP,
  email,
  saveToLocalMembers,
  setSaveToLocalMembers,
  referralCode,
  setReferralCode,
  validatingReferral,
  referralError,
  onValidateReferralCode,
  recruiterPreview,
  ketuaPreview,
  onJumpToStep,
}) => {
  const statusKawinLabel =
    DPP_STATUS_KAWIN_OPTIONS.find((o) => o.value === statusPerkawinan)?.label || statusPerkawinan;
  const pendidikanLabel =
    DPP_PENDIDIKAN_OPTIONS.find((o) => o.value === pendidikan)?.label || pendidikan;

  return (
    <div className="space-y-4">
      {/* Ringkasan Data Tahap 1-3 */}
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            Tinjauan Data Pendaftar
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Pastikan berkas foto, NIK, biodata, dan domisili sudah sesuai sebelum mengirimkan pendaftaran.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
          {/* Ringkasan Tahap 1 */}
          <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Tahap 1 · Foto &amp; KTP
              </span>
              <button
                type="button"
                onClick={() => onJumpToStep(1)}
                className="text-[11px] font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Ubah
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-14 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                {resolveImageUrl(fotoProfilUrl) ? (
                  <img src={resolveImageUrl(fotoProfilUrl)} alt="Profil" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[9px] text-slate-400">Profil</span>
                )}
              </div>
              <div className="w-18 h-12 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                {resolveImageUrl(fotoKtpUrl) ? (
                  <img src={resolveImageUrl(fotoKtpUrl)} alt="KTP" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[9px] text-slate-400">KTP</span>
                )}
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="font-bold text-slate-900 dark:text-white truncate">{namaLengkap || '-'}</div>
              <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">NIK: {nik || '-'}</div>
            </div>
          </div>

          {/* Ringkasan Tahap 2 */}
          <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Tahap 2 · Biodata
              </span>
              <button
                type="button"
                onClick={() => onJumpToStep(2)}
                className="text-[11px] font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Ubah
              </button>
            </div>
            <div className="space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
              <div>
                TTL: <strong className="text-slate-900 dark:text-white">{tempatLahir || 'MANADO'}, {tanggalLahir || '1990-01-01'}</strong>
              </div>
              <div>
                Jenis Kelamin: <strong className="text-slate-900 dark:text-white">{jenisKelamin}</strong>
              </div>
              <div>
                Agama &amp; Status: <strong className="text-slate-900 dark:text-white">{agama} · {statusKawinLabel}</strong>
              </div>
              <div>
                Pendidikan / Kerja: <strong className="text-slate-900 dark:text-white">{pendidikanLabel} · {pekerjaan || 'Wiraswasta'}</strong>
              </div>
            </div>
          </div>

          {/* Ringkasan Tahap 3 */}
          <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Tahap 3 · Domisili &amp; Kontak
              </span>
              <button
                type="button"
                onClick={() => onJumpToStep(3)}
                className="text-[11px] font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Ubah
              </button>
            </div>
            <div className="space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
              <div>
                Wilayah: <strong className="text-slate-900 dark:text-white">{dpd}</strong>
              </div>
              <div>
                DPC / DPRt: <strong className="text-slate-900 dark:text-white">Kec. {dpc || '-'} / {dprt || '-'}</strong>
              </div>
              <div className="truncate" title={alamatLengkap}>
                Alamat: <strong className="text-slate-900 dark:text-white">{alamatLengkap || '-'} (RT {rtNumber || '1'}/RW {rwNumber || '1'})</strong>
              </div>
              <div>
                Kontak: <strong className="text-slate-900 dark:text-white">{nomorHP || 'Otomatis'} · {email || 'Otomatis'}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Kartu Atribusi Kader Perekrut & Ketua Langsung */}
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Atribusi Kader Perekrut &amp; Ketua Langsung (Leaderboard)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Terisi otomatis dari akun Anda (hierarki hingga Ketua DPW Sulut). Opsional ubah kode referral bila mendaftarkan atas nama kader lain.
            </p>
          </div>

          {setReferralCode && onValidateReferralCode && (
            <div className="flex items-center gap-1.5 shrink-0">
              <input
                type="text"
                value={referralCode || ''}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="Kode Referral (mis. NSD-...)"
                className="w-40 sm:w-44 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#1A3282]"
              />
              <button
                type="button"
                onClick={() => onValidateReferralCode()}
                disabled={validatingReferral}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {validatingReferral ? 'Cek...' : 'Cek'}
              </button>
            </div>
          )}
        </div>

        {referralError && (
          <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
            {referralError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Kader Perekrut Tercatat
            </div>
            <div className="font-bold text-slate-800 dark:text-slate-100 truncate mt-0.5">
              {recruiterPreview?.nama || 'Otomatis dari Sesi Akun'}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {recruiterPreview?.jabatan || 'Pengurus Partai NasDem'}
              {recruiterPreview?.kodeReferral ? ` · ${recruiterPreview.kodeReferral}` : ''}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Ketua Langsung Hierarkis
            </div>
            <div className="font-bold text-slate-800 dark:text-slate-100 truncate mt-0.5">
              {ketuaPreview?.nama || 'Deteksi Otomatis Sesuai Wilayah'}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {ketuaPreview
                ? `${ketuaPreview.jabatan}${ketuaPreview.tingkat ? ` · Tingkat ${ketuaPreview.tingkat}` : ''}`
                : 'Pimpinan DPRt / DPC / DPD / Ketua DPW Sulut'}
            </div>
          </div>
        </div>

        <label className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={saveToLocalMembers}
            onChange={(e) => setSaveToLocalMembers(e.target.checked)}
            className="w-4 h-4 rounded text-[#1A3282]"
          />
          <span>Simpan otomatis ke Database Anggota DPW Sulut &amp; catat poin perekrut</span>
        </label>
      </div>
    </div>
  );
};
