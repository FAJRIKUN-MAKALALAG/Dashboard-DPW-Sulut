import React, { useState } from 'react';
import { DirectLeaderInfo } from '../types';
import { DppEktaDocumentsSection } from './form/DppEktaDocumentsSection';
import { DppEktaStep1IdentityFields } from './form/DppEktaStep1IdentityFields';
import { DppEktaIdentitySection } from './form/DppEktaIdentitySection';
import { DppEktaDomicileSection } from './form/DppEktaDomicileSection';
import { DppEktaStep4ReviewReferral } from './form/DppEktaStep4ReviewReferral';

type RegistrationStep = 1 | 2 | 3 | 4;

const STEPS: { id: RegistrationStep; shortLabel: string; title: string }[] = [
  { id: 1, shortLabel: 'Tahap 1', title: 'Foto & Identitas KTP' },
  { id: 2, shortLabel: 'Tahap 2', title: 'Biodata Pribadi' },
  { id: 3, shortLabel: 'Tahap 3', title: 'Domisili & Kontak' },
  { id: 4, shortLabel: 'Tahap 4', title: 'Perekrut & Konfirmasi' },
];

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
  onSubmit: (e: React.FormEvent) => void;
}

export const DppEktaFormTab: React.FC<DppEktaFormTabProps> = (props) => {
  const [currentStep, setCurrentStep] = useState<RegistrationStep>(1);
  const [stepError, setStepError] = useState<string | null>(null);

  const getStep1Missing = (): string[] => {
    const missing: string[] = [];
    if (!props.fotoProfilUrl) missing.push('Pasfoto Profil');
    if (!props.fotoKtpUrl) missing.push('Foto e-KTP');
    if (props.cleanNik.length !== 16) missing.push('NIK 16 digit');
    if (!props.namaLengkap.trim()) missing.push('Nama Lengkap sesuai KTP');
    return missing;
  };

  const getStep2Missing = (): string[] => {
    const missing: string[] = [];
    if (!props.jenisKelamin) missing.push('Jenis Kelamin');
    if (!props.statusPerkawinan) missing.push('Status Perkawinan');
    if (!props.agama) missing.push('Agama');
    if (!props.pekerjaan.trim()) missing.push('Pekerjaan');
    return missing;
  };

  const getStep3Missing = (): string[] => {
    const missing: string[] = [];
    if (!props.dpd.trim()) missing.push('Kabupaten/Kota (DPD)');
    if (!props.dpc.trim()) missing.push('Kecamatan (DPC)');
    if (!props.dprt.trim()) missing.push('Kelurahan/Desa (DPRt)');
    if (!props.alamatLengkap.trim()) missing.push('Alamat Domisili Lengkap');
    return missing;
  };

  const step1Missing = getStep1Missing();
  const step2Missing = getStep2Missing();
  const step3Missing = getStep3Missing();

  const step1Valid = step1Missing.length === 0;
  const step2Valid = step2Missing.length === 0;
  const step3Valid = step3Missing.length === 0;

  const isStepUnlocked = (step: RegistrationStep): boolean => {
    if (step === 1) return true;
    if (step === 2) return step1Valid;
    if (step === 3) return step1Valid && step2Valid;
    return step1Valid && step2Valid && step3Valid;
  };

  const getMissingForStep = (step: RegistrationStep): string[] => {
    if (step === 1) return step1Missing;
    if (step === 2) return step2Missing;
    if (step === 3) return step3Missing;
    return [];
  };

  const findFirstIncompletePrerequisite = (targetStep: RegistrationStep): { step: RegistrationStep; missing: string[] } | null => {
    if (targetStep > 1 && !step1Valid) return { step: 1, missing: step1Missing };
    if (targetStep > 2 && !step2Valid) return { step: 2, missing: step2Missing };
    if (targetStep > 3 && !step3Valid) return { step: 3, missing: step3Missing };
    return null;
  };

  const goToStep = (targetStep: RegistrationStep) => {
    if (targetStep <= currentStep) {
      setStepError(null);
      setCurrentStep(targetStep);
      return;
    }
    const blocker = findFirstIncompletePrerequisite(targetStep);
    if (blocker) {
      setStepError(`Tahap ${blocker.step} belum lengkap. Wajib diisi: ${blocker.missing.join(', ')}.`);
      setCurrentStep(blocker.step);
      return;
    }
    setStepError(null);
    setCurrentStep(targetStep);
  };

  const handleNextStep = () => {
    if (currentStep < 4) {
      goToStep((currentStep + 1) as RegistrationStep);
    }
  };

  const handlePrevStep = () => {
    setStepError(null);
    if (currentStep > 1) {
      setCurrentStep((currentStep - 1) as RegistrationStep);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    if (currentStep < 4) {
      e.preventDefault();
      handleNextStep();
      return;
    }
    const blocker = findFirstIncompletePrerequisite(4);
    if (blocker && !props.nikDppCheckInfo?.existsInDpp) {
      e.preventDefault();
      setStepError(`Tahap ${blocker.step} belum lengkap. Wajib diisi: ${blocker.missing.join(', ')}.`);
      setCurrentStep(blocker.step);
      return;
    }
    props.onSubmit(e);
  };

  const currentMissing = getMissingForStep(currentStep);

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {/* 4-Step Progress Stepper */}
      <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {STEPS.map((step) => {
            const unlocked = isStepUnlocked(step.id);
            const isActive = currentStep === step.id;
            const isCompleted =
              (step.id === 1 && step1Valid) ||
              (step.id === 2 && step1Valid && step2Valid) ||
              (step.id === 3 && step1Valid && step2Valid && step3Valid) ||
              (step.id === 4 && currentStep === 4 && step1Valid && step2Valid && step3Valid);

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => goToStep(step.id)}
                className={`p-2.5 sm:px-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                  !unlocked
                    ? 'bg-slate-50/70 dark:bg-slate-950/30 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                    : isActive
                    ? 'bg-slate-50 dark:bg-slate-800/80 border-[#1A3282] dark:border-blue-500 ring-1 ring-[#1A3282]/15 cursor-pointer'
                    : isCompleted
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-50/70 cursor-pointer'
                    : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-[#1A3282] text-white'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {step.id}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {step.shortLabel}
                    </span>
                    {!unlocked && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        Terkunci
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {step.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {stepError && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {stepError}
        </div>
      )}

      {/* TAHAP 1: Upload Foto Profil, Upload Foto KTP, NIK & Nama Sesuai KTP */}
      {currentStep === 1 && (
        <div className="space-y-4">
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
            checkingNikStatus={props.checkingNikStatus}
            nikDppCheckInfo={props.nikDppCheckInfo}
            setNikDppCheckInfo={props.setNikDppCheckInfo}
            onCheckNikInDpp={props.onCheckNikInDpp}
            onSyncExistingEkta={props.onSyncExistingEkta}
            isSyncingExisting={props.isSyncingExisting}
            manualEktaInput={props.manualEktaInput}
            setManualEktaInput={props.setManualEktaInput}
          />
        </div>
      )}

      {/* TAHAP 2: Biodata Pribadi */}
      {currentStep === 2 && (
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
      )}

      {/* TAHAP 3: Wilayah Domisili & Kontak */}
      {currentStep === 3 && (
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
          nomorHP={props.nomorHP}
          setNomorHP={props.setNomorHP}
          email={props.email}
          setEmail={props.setEmail}
          cleanNik={props.cleanNik}
          availableSubdistricts={props.availableSubdistricts}
          availableVillages={props.availableVillages}
          isDpdLocked={props.isDpdLocked}
          isDpcLocked={props.isDpcLocked}
          isDprtLocked={props.isDprtLocked}
        />
      )}

      {/* TAHAP 4: Tinjauan Data, Perekrut & Konfirmasi */}
      {currentStep === 4 && (
        <DppEktaStep4ReviewReferral
          fotoProfilUrl={props.fotoProfilUrl}
          fotoKtpUrl={props.fotoKtpUrl}
          nik={props.nik}
          namaLengkap={props.namaLengkap}
          tempatLahir={props.tempatLahir}
          tanggalLahir={props.tanggalLahir}
          jenisKelamin={props.jenisKelamin}
          agama={props.agama}
          statusPerkawinan={props.statusPerkawinan}
          pendidikan={props.pendidikan}
          pekerjaan={props.pekerjaan}
          dpd={props.dpd}
          dpc={props.dpc}
          dprt={props.dprt}
          alamatLengkap={props.alamatLengkap}
          rtNumber={props.rtNumber}
          rwNumber={props.rwNumber}
          nomorHP={props.nomorHP}
          email={props.email}
          saveToLocalMembers={props.saveToLocalMembers}
          setSaveToLocalMembers={props.setSaveToLocalMembers}
          referralCode={props.referralCode}
          setReferralCode={props.setReferralCode}
          validatingReferral={props.validatingReferral}
          referralError={props.referralError}
          onValidateReferralCode={props.onValidateReferralCode}
          recruiterPreview={props.recruiterPreview}
          ketuaPreview={props.ketuaPreview}
          onJumpToStep={(s) => {
            setStepError(null);
            setCurrentStep(s);
          }}
        />
      )}

      {/* Navigation & Submit Footer */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {currentStep > 1 && (
            <button
              type="button"
              onClick={handlePrevStep}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors"
            >
              Kembali
            </button>
          )}
          <div className="text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Tahap {currentStep} dari 4
            </span>
            {currentStep < 4 && (
              <span
                className={`ml-2 text-[11px] font-medium ${
                  currentMissing.length > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {currentMissing.length > 0
                  ? `· Wajib dilengkapi: ${currentMissing.join(', ')}`
                  : '· Tahap ini lengkap'}
              </span>
            )}
          </div>
        </div>

        {currentStep < 4 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="px-6 py-2.5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            Lanjut ke Tahap {currentStep + 1}
          </button>
        ) : props.nikDppCheckInfo?.existsInDpp ? (
          <button
            type="button"
            onClick={props.onSyncExistingEkta}
            disabled={props.isSyncingExisting || props.isSubmitting}
            className="px-6 py-2.5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-60"
          >
            {props.isSyncingExisting
              ? 'Menyinkronkan e-KTA dari DPP Pusat...'
              : 'Tarik & Sinkronkan e-KTA Resmi dari Pusat'}
          </button>
        ) : (
          <button
            type="submit"
            disabled={props.isSubmitting || !isStepUnlocked(4)}
            className="px-6 py-2.5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {props.isSubmitting
              ? 'Mendaftarkan Anggota & e-KTA DPP...'
              : 'Daftarkan Anggota & Terbitkan e-KTA DPP'}
          </button>
        )}
      </div>
    </form>
  );
};
