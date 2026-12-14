import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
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
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  setJenisKelamin: (v: 'Laki-laki' | 'Perempuan') => void;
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
  const [showOptionalData, setShowOptionalData] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const missingRequired: string[] = [];
  if (!props.fotoProfilUrl) missingRequired.push('Pasfoto Profil');
  if (!props.fotoKtpUrl) missingRequired.push('Foto KTP');
  if (props.cleanNik.length !== 16) missingRequired.push('NIK 16 digit');
  if (!props.namaLengkap.trim()) missingRequired.push('Nama Lengkap');
  if (!props.dpd.trim()) missingRequired.push('Kabupaten/Kota');
  if (!props.dpc.trim()) missingRequired.push('Kecamatan');
  if (!props.dprt.trim()) missingRequired.push('Kelurahan/Desa');
  if (!props.alamatLengkap.trim()) missingRequired.push('Alamat Lengkap');

  const isReady = missingRequired.length === 0;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isReady || props.isSubmitting) return;
    setIsConfirmModalOpen(true);
  };

  const handleConfirmAndPublish = async () => {
    await props.onSubmit();
    setIsConfirmModalOpen(false);
  };

  return (
    <>
    <form onSubmit={handleFormSubmit} className="space-y-4">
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

      <DppEktaDomicileSection
        dpd={props.dpd}
        setDpd={props.setDpd}
        dpc={props.dpc}
        setDpc={props.setDpc}
        dprt={props.dprt}
        setDprt={props.setDprt}
        alamatLengkap={props.alamatLengkap}
        setAlamatLengkap={props.setAlamatLengkap}
        availableSubdistricts={props.availableSubdistricts}
        availableVillages={props.availableVillages}
        isDpdLocked={props.isDpdLocked}
        isDpcLocked={props.isDpcLocked}
        isDprtLocked={props.isDprtLocked}
      />

      {/* Tombol Lipat Data Tambahan (Opsional) agar tampilan utama tetap ringkas */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowOptionalData((prev) => !prev)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        >
          <div>
            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              Data Tambahan (Opsional)
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Biodata lengkap, RT/RW, Email, dan Kode Perekrut (otomatis terisi bila dikosongkan).
            </p>
          </div>
          {showOptionalData ? (
            <ChevronUp className="w-5 h-5 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
          )}
        </button>

        {showOptionalData && (
          <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-4">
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 px-1">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  RT / RW
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={props.rtNumber}
                    onChange={(e) => props.setRtNumber(e.target.value)}
                    placeholder="RT"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-center text-slate-900 dark:text-white"
                  />
                  <span className="text-xs text-slate-400">/</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={props.rwNumber}
                    onChange={(e) => props.setRwNumber(e.target.value)}
                    placeholder="RW"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-center text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Email (Kosong = Otomatis)
                </label>
                <input
                  type="email"
                  value={props.email}
                  onChange={(e) => props.setEmail(e.target.value)}
                  placeholder="Otomatis jika dikosongkan"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {props.setReferralCode && props.onValidateReferralCode && (
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Kode Perekrut (Otomatis: {props.recruiterPreview?.nama || 'Akun Anda'})
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={props.referralCode || ''}
                      onChange={(e) => props.setReferralCode?.(e.target.value.toUpperCase())}
                      placeholder="Kode Referral"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => props.onValidateReferralCode?.()}
                      disabled={props.validatingReferral}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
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
        )}
      </div>

      {/* Footer Submit Tunggal yang Jelas */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs sm:text-sm font-medium">
          {!isReady ? (
            <span className="text-amber-700 dark:text-amber-400">
              Belum diisi: <strong>{missingRequired.join(', ')}</strong>
            </span>
          ) : (
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
              Data wajib sudah lengkap. Siap didaftarkan.
            </span>
          )}
        </div>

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
        sayap: props.sayap,
        dpd: props.dpd.trim(),
        dpc: props.dpc.trim(),
        dprt: props.dprt.trim(),
        rtNumber: props.rtNumber,
        rwNumber: props.rwNumber,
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
