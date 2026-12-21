import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { DirectLeaderInfo } from '../types';
import { DppEktaDocumentsSection } from './form/DppEktaDocumentsSection';
import { DppEktaStep1IdentityFields } from './form/DppEktaStep1IdentityFields';
import { DppEktaIdentitySection } from './form/DppEktaIdentitySection';
import { DppEktaDomicileSection } from './form/DppEktaDomicileSection';
import { DppEktaConfirmModal } from './form/DppEktaConfirmModal';

interface DppEktaFormTabProps {
  nik: string;
  setNik: (v: string) => void;
  cleanNik: string;
  namaLengkap: string;
  setNamaLengkap: (v: string) => void;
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
  fotoKtpUrl: string;
  setFotoKtpUrl: (v: string) => void;
  fotoProfilUrl: string;
  setFotoProfilUrl?: (v: string) => void;
  saveToLocalMembers: boolean;
  setSaveToLocalMembers: (v: boolean) => void;
  onUploadFile: (e: React.ChangeEvent<HTMLInputElement>, target: 'ktp' | 'profil') => void;
  checkingNikStatus: boolean;
  nikDppCheckInfo: {
    checked: boolean;
    existsInDpp: boolean;
    nomorEktaDpp?: string;
    namaDpp?: string;
    existsInLocal: boolean;
  } | null;
  setNikDppCheckInfo: (v: null) => void;
  onCheckNikInDpp: () => void;
  onSyncExistingEkta?: () => void;
  isSyncingExisting?: boolean;
  manualEktaInput?: string;
  setManualEktaInput?: (v: string) => void;
  availableSubdistricts: { name: string; villages: string[] }[];
  availableVillages: string[];
  isDpdLocked?: boolean;
  isDpcLocked?: boolean;
  isDprtLocked?: boolean;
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
  isSubmitting: boolean;
  onSubmit: (e?: React.FormEvent) => void | Promise<void>;
}

export const DppEktaFormTab: React.FC<DppEktaFormTabProps> = (props) => {
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const formTopRef = useRef<HTMLFormElement | null>(null);

  const missingStep1: string[] = [];
  if (!props.fotoProfilUrl) missingStep1.push('Pasfoto Profil');
  if (!props.fotoKtpUrl) missingStep1.push('Foto KTP');
  if (props.cleanNik.length !== 16) missingStep1.push('NIK 16 digit');
  if (!props.namaLengkap.trim()) missingStep1.push('Nama Lengkap');
  if (!props.nomorHP.trim()) missingStep1.push('Nomor HP / WhatsApp');

  const missingStep2: string[] = [];
  if (!props.dpd.trim()) missingStep2.push('Kabupaten/Kota');
  if (!props.dpc.trim()) missingStep2.push('Kecamatan');
  if (!props.dprt.trim()) missingStep2.push('Kelurahan/Desa');
  if (!props.rtNumber.trim()) missingStep2.push('RT');
  if (!props.rwNumber.trim()) missingStep2.push('RW');
  if (!props.alamatLengkap.trim()) missingStep2.push('Alamat Lengkap');
  if (!props.tempatLahir.trim()) missingStep2.push('Tempat Lahir');
  if (!props.tanggalLahir) missingStep2.push('Tanggal Lahir');
  if (!props.jenisKelamin) missingStep2.push('Jenis Kelamin');
  if (!props.golonganDarah) missingStep2.push('Golongan Darah');
  if (!props.statusPerkawinan) missingStep2.push('Status Perkawinan');
  if (!props.agama) missingStep2.push('Agama');
  if (!props.pendidikan) missingStep2.push('Pendidikan Terakhir');
  if (!props.pekerjaan.trim()) missingStep2.push('Pekerjaan');

  const missingAll = [...missingStep1, ...missingStep2];
  const isStep1Ready = missingStep1.length === 0;
  const isStep2Ready = missingStep2.length === 0;
  const isReady = missingAll.length === 0;

  const goToStep = (step: 1 | 2) => {
    setCurrentStep(step);
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep === 1) {
      if (isStep1Ready) goToStep(2);
      return;
    }
    if (!isReady || props.isSubmitting) return;
    setIsConfirmModalOpen(true);
  };

  const handleConfirmAndPublish = async () => {
    await props.onSubmit();
    setIsConfirmModalOpen(false);
  };

  const normalizedSayap = props.sayap === 'NONE' ? '' : props.sayap;

  return (
    <>
    <form ref={formTopRef} onSubmit={handleFormSubmit} className="space-y-4">
      {/* Indikator Pembagian 2 Tahap Pendaftaran (Semua Kolom Terbuka & Wajib Kecuali Email) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => goToStep(1)}
          className={`p-3 sm:p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
            currentStep === 1
              ? 'bg-[#1A3282] text-white border-[#1A3282] shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                currentStep === 1
                  ? 'bg-white/20 text-white'
                  : isStep1Ready
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isStep1Ready ? <CheckCircle2 className="w-4 h-4" /> : '1'}
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold truncate">Tahap 1: Foto &amp; Identitas Utama</div>
              <div
                className={`text-[11px] truncate ${
                  currentStep === 1 ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Pasfoto, Foto KTP, NIK, Nama, No. HP
              </div>
            </div>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
              isStep1Ready
                ? currentStep === 1
                  ? 'bg-emerald-400/25 text-emerald-100'
                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : currentStep === 1
                  ? 'bg-amber-400/25 text-amber-100'
                  : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
            }`}
          >
            {isStep1Ready ? 'Lengkap' : `${missingStep1.length} wajib`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => goToStep(2)}
          className={`p-3 sm:p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
            currentStep === 2
              ? 'bg-[#1A3282] text-white border-[#1A3282] shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                currentStep === 2
                  ? 'bg-white/20 text-white'
                  : isStep2Ready
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isStep2Ready ? <CheckCircle2 className="w-4 h-4" /> : '2'}
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold truncate">Tahap 2: Domisili &amp; Biodata Lengkap</div>
              <div
                className={`text-[11px] truncate ${
                  currentStep === 2 ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Alamat, RT/RW, Biodata KTP, Sayap &amp; Email
              </div>
            </div>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
              isStep2Ready
                ? currentStep === 2
                  ? 'bg-emerald-400/25 text-emerald-100'
                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : currentStep === 2
                  ? 'bg-amber-400/25 text-amber-100'
                  : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
            }`}
          >
            {isStep2Ready ? 'Lengkap' : `${missingStep2.length} wajib`}
          </span>
        </button>
      </div>

      {currentStep === 1 && (
        <div className="space-y-4 animate-page-enter">
          <DppEktaDocumentsSection
            fotoKtpUrl={props.fotoKtpUrl}
            setFotoKtpUrl={props.setFotoKtpUrl}
            fotoProfilUrl={props.fotoProfilUrl}
            setFotoProfilUrl={props.setFotoProfilUrl}
            onUploadFile={props.onUploadFile}
          />

          <DppEktaStep1IdentityFields
            nik={props.nik}
            setNik={props.setNik}
            cleanNik={props.cleanNik}
            namaLengkap={props.namaLengkap}
            setNamaLengkap={props.setNamaLengkap}
            nomorHP={props.nomorHP}
            setNomorHP={props.setNomorHP}
            checkingNikStatus={props.checkingNikStatus}
            nikDppCheckInfo={props.nikDppCheckInfo}
            setNikDppCheckInfo={props.setNikDppCheckInfo}
            onCheckNikInDpp={props.onCheckNikInDpp}
            onSyncExistingEkta={props.onSyncExistingEkta}
            isSyncingExisting={props.isSyncingExisting}
            manualEktaInput={props.manualEktaInput}
            setManualEktaInput={props.setManualEktaInput}
          />

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-medium">
              {!isStep1Ready ? (
                <span className="text-amber-700 dark:text-amber-400">
                  Belum diisi di Tahap 1: <strong>{missingStep1.join(', ')}</strong>
                </span>
              ) : (
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  Data Tahap 1 lengkap. Lanjutkan ke Tahap 2 untuk mengisi Domisili &amp; Biodata.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 justify-end">
              {props.nikDppCheckInfo?.existsInDpp && (
                <button
                  type="button"
                  onClick={props.onSyncExistingEkta}
                  disabled={props.isSyncingExisting || props.isSubmitting}
                  className="px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {props.isSyncingExisting ? 'Menyimpan...' : 'Simpan & Sinkronkan e-KTA'}
                </button>
              )}
              <button
                type="button"
                onClick={() => goToStep(2)}
                disabled={!isStep1Ready}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-sm font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Lanjut ke Tahap 2</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <div className="space-y-4 animate-page-enter">
          <DppEktaDomicileSection
            dpd={props.dpd}
            setDpd={props.setDpd}
            dpc={props.dpc}
            setDpc={props.setDpc}
            dprt={props.dprt}
            setDprt={props.setDprt}
            rtNumber={props.rtNumber}
            setRtNumber={props.setRtNumber}
            rwNumber={props.rwNumber}
            setRwNumber={props.setRwNumber}
            alamatLengkap={props.alamatLengkap}
            setAlamatLengkap={props.setAlamatLengkap}
            availableSubdistricts={props.availableSubdistricts}
            availableVillages={props.availableVillages}
            isDpdLocked={props.isDpdLocked}
            isDpcLocked={props.isDpcLocked}
            isDprtLocked={props.isDprtLocked}
          />

          <DppEktaIdentitySection
            tempatLahir={props.tempatLahir}
            setTempatLahir={props.setTempatLahir}
            tanggalLahir={props.tanggalLahir}
            setTanggalLahir={props.setTanggalLahir}
            jenisKelamin={props.jenisKelamin}
            setJenisKelamin={props.setJenisKelamin}
            golonganDarah={props.golonganDarah}
            setGolonganDarah={props.setGolonganDarah}
            statusPerkawinan={props.statusPerkawinan}
            setStatusPerkawinan={props.setStatusPerkawinan}
            agama={props.agama}
            setAgama={props.setAgama}
            pendidikan={props.pendidikan}
            setPendidikan={props.setPendidikan}
            pekerjaan={props.pekerjaan}
            setPekerjaan={props.setPekerjaan}
            sayap={props.sayap}
            setSayap={props.setSayap}
          />

          {/* Kontak Email (Opsional) & Kode Perekrut — Selalu Terbuka */}
          <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                3. Email &amp; Kode Perekrut
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  Email <span className="text-xs font-normal text-slate-400">(Opsional — Kosong = Otomatis dari Sistem)</span>
                </label>
                <input
                  type="email"
                  value={props.email}
                  onChange={(e) => props.setEmail(e.target.value)}
                  placeholder="Kosongkan agar dibuatkan otomatis oleh sistem"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {props.setReferralCode && props.onValidateReferralCode && (
                <div className="space-y-1.5">
                  <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                    Kode Perekrut <span className="text-xs font-normal text-slate-400">(Opsional · Otomatis: {props.recruiterPreview?.nama || 'Akun Anda'})</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={props.referralCode || ''}
                      onChange={(e) => props.setReferralCode?.(e.target.value.toUpperCase())}
                      placeholder="Kode Referral"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => props.onValidateReferralCode?.()}
                      disabled={props.validatingReferral}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
                    >
                      {props.validatingReferral ? '...' : 'Cek'}
                    </button>
                  </div>
                  {props.referralError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">{props.referralError}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Footer Submit Tahap 2 */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-medium">
              {!isReady ? (
                <span className="text-amber-700 dark:text-amber-400">
                  Belum diisi: <strong>{missingAll.join(', ')}</strong>
                </span>
              ) : (
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  Seluruh data Tahap 1 &amp; Tahap 2 sudah lengkap. Siap didaftarkan.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 justify-between sm:justify-end shrink-0">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-bold cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Tahap 1</span>
              </button>

              {props.nikDppCheckInfo?.existsInDpp ? (
                <button
                  type="button"
                  onClick={props.onSyncExistingEkta}
                  disabled={props.isSyncingExisting || props.isSubmitting}
                  className="px-6 py-3 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-sm font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {props.isSyncingExisting ? 'Menyimpan...' : 'Simpan & Sinkronkan e-KTA'}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={props.isSubmitting || !isReady}
                  className="px-6 py-3 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-sm font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {props.isSubmitting ? 'Mendaftarkan Anggota...' : 'Daftarkan Anggota & Terbitkan e-KTA'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </form>

    <DppEktaConfirmModal
      isOpen={isConfirmModalOpen}
      isSubmitting={props.isSubmitting}
      onCancel={() => setIsConfirmModalOpen(false)}
      onConfirm={handleConfirmAndPublish}
      data={{
        nik: props.cleanNik,
        namaLengkap: props.namaLengkap.trim(),
        tempatLahir: props.tempatLahir.trim(),
        tanggalLahir: props.tanggalLahir,
        jenisKelamin: props.jenisKelamin,
        golonganDarah: props.golonganDarah,
        statusPerkawinan: props.statusPerkawinan,
        agama: props.agama,
        pendidikan: props.pendidikan,
        pekerjaan: props.pekerjaan.trim(),
        sayap: normalizedSayap,
        dpd: props.dpd.trim(),
        dpc: props.dpc.trim(),
        dprt: props.dprt.trim(),
        rtNumber: props.rtNumber.trim(),
        rwNumber: props.rwNumber.trim(),
        alamatLengkap: props.alamatLengkap.trim(),
        nomorHP: props.nomorHP.trim(),
        email: props.email.trim(),
        fotoKtpUrl: props.fotoKtpUrl,
        fotoProfilUrl: props.fotoProfilUrl,
        recruiterName: props.recruiterPreview?.nama,
      }}
    />
    </>
  );
};
