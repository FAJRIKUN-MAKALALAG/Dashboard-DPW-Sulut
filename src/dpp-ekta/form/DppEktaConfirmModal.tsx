import React from 'react';
import { AlertCircle, CheckCircle2, FileCheck2, IdCard, Loader2, MapPin, User, X } from 'lucide-react';
import { resolveImageUrl } from '../../utils/imageUtils';
import {
  DPP_PENDIDIKAN_OPTIONS,
  DPP_SAYAP_OPTIONS,
  DPP_STATUS_KAWIN_OPTIONS,
} from '../dppEktaService';

interface DppEktaConfirmModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  data: {
    nik: string;
    namaLengkap: string;
    tempatLahir: string;
    tanggalLahir: string;
    jenisKelamin: string;
    golonganDarah: string;
    statusPerkawinan: string;
    agama: string;
    pendidikan: string;
    pekerjaan: string;
    sayap: string;
    dpd: string;
    dpc: string;
    dprt: string;
    rtNumber: string;
    rwNumber: string;
    alamatLengkap: string;
    nomorHP: string;
    email: string;
    fotoKtpUrl: string;
    fotoProfilUrl: string;
    recruiterName?: string;
  };
}

export const DppEktaConfirmModal: React.FC<DppEktaConfirmModalProps> = ({
  isOpen,
  isSubmitting,
  onCancel,
  onConfirm,
  data,
}) => {
  if (!isOpen) return null;

  const pendidikanLabel =
    DPP_PENDIDIKAN_OPTIONS.find((o) => o.value === data.pendidikan)?.label || data.pendidikan || '-';
  const kawinLabel =
    DPP_STATUS_KAWIN_OPTIONS.find((o) => o.value === data.statusPerkawinan)?.label ||
    data.statusPerkawinan ||
    '-';
  const sayapLabel =
    DPP_SAYAP_OPTIONS.find((o) => o.value === data.sayap)?.label || '- Tanpa Sayap / Umum -';

  return (
    <div
      onClick={() => !isSubmitting && onCancel()}
      className="fixed inset-0 z-[100] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-backdrop-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dpp-confirm-title"
        className="w-full max-w-2xl max-h-[92dvh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-modal-pop"
      >
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1A3282] text-white flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="dpp-confirm-title"
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate"
              >
                Konfirmasi Data Pendaftaran &amp; e-KTA
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Periksa kembali seluruh data sebelum dikirim ke server DPP NasDem.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            title="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Notice Penting */}
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              Pastikan <strong>16 digit NIK</strong> dan <strong>Nama Lengkap</strong> sudah sama persis dengan KTP asli sebelum menekan tombol terbitkan e-KTA.
            </span>
          </div>

          {/* Pasfoto & Foto KTP */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <div className="w-12 h-16 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 shrink-0">
                {resolveImageUrl(data.fotoProfilUrl) ? (
                  <img
                    src={resolveImageUrl(data.fotoProfilUrl)}
                    alt="Pasfoto Profil"
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                  Pasfoto Profil
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  <CheckCircle2 className="w-3 h-3" /> Siap
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <div className="w-20 h-14 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-900 shrink-0">
                {resolveImageUrl(data.fotoKtpUrl) ? (
                  <img
                    src={resolveImageUrl(data.fotoKtpUrl)}
                    alt="Foto e-KTP"
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                  Foto e-KTP
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  <CheckCircle2 className="w-3 h-3" /> Siap
                </span>
              </div>
            </div>
          </div>

          {/* Highlight NIK & Nama */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#1A3282]/5 dark:bg-[#1A3282]/20 border border-[#1A3282]/20 dark:border-[#1A3282]/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1A3282] dark:text-amber-300">
                <IdCard className="w-3.5 h-3.5" />
                <span>NIK e-KTP (16 Digit)</span>
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                {data.nik.length} Digit
              </span>
            </div>
            <div className="text-base sm:text-lg font-mono font-black tracking-wider text-slate-900 dark:text-white break-all">
              {data.nik}
            </div>
            <div className="pt-1 border-t border-[#1A3282]/10 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Nama Lengkap</span>
              <span className="font-bold text-slate-900 dark:text-white">{data.namaLengkap}</span>
            </div>
          </div>

          {/* Detail Biodata & Domisili */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 pb-1 border-b border-slate-200/80 dark:border-slate-800">
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span>Biodata &amp; Kontak</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">TTL</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {data.tempatLahir || data.tanggalLahir
                    ? `${data.tempatLahir || '-'}, ${data.tanggalLahir || '-'}`
                    : '-'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Gender / Gol. Darah</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {data.jenisKelamin || '-'} / {data.golonganDarah || '-'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Agama / Status</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {data.agama || '-'} · {kawinLabel}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Pendidikan / Kerja</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {pendidikanLabel} · {data.pekerjaan || '-'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">No. HP / WA</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white text-right">
                  {data.nomorHP || '-'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right break-all">
                  {data.email || 'Otomatis oleh sistem'}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 pb-1 border-b border-slate-200/80 dark:border-slate-800">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>Domisili &amp; Keanggotaan</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">DPD (Kab/Kota)</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">{data.dpd}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">DPC (Kecamatan)</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">{data.dpc}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">DPRt (Kel/Desa)</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">{data.dprt}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">RT / RW</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white text-right">
                  {data.rtNumber || data.rwNumber ? `${data.rtNumber || '-'} / ${data.rwNumber || '-'}` : '-'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">Alamat</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {data.alamatLengkap || '-'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 shrink-0">Sayap / Perekrut</span>
                <span className="font-semibold text-slate-900 dark:text-white text-right">
                  {data.sayap ? sayapLabel : 'Umum'}
                  {data.recruiterName ? ` · ${data.recruiterName}` : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3.5 sm:px-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="btn-white px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Periksa / Ubah Lagi
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="px-5 py-2.5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs sm:text-sm font-bold shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menerbitkan e-KTA...</span>
              </>
            ) : (
              <span>Ya, Daftarkan &amp; Terbitkan e-KTA</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
