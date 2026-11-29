import React, { useState, useRef } from 'react';
import { compressImageFile, resolveImageUrl } from '../../utils/imageUtils';
import { ImageCropperModal, ImageCropResult } from '../../components/ui/ImageCropperModal';

interface DppEktaDocumentsSectionProps {
  fotoKtpUrl: string;
  setFotoKtpUrl: (v: string) => void;
  fotoProfilUrl: string;
  setFotoProfilUrl?: (v: string) => void;
  onUploadFile: (e: React.ChangeEvent<HTMLInputElement>, target: 'ktp' | 'profil') => void;
}

export const DppEktaDocumentsSection: React.FC<DppEktaDocumentsSectionProps> = ({
  fotoKtpUrl,
  setFotoKtpUrl,
  fotoProfilUrl,
  setFotoProfilUrl,
  onUploadFile,
}) => {
  const [ktpCropSource, setKtpCropSource] = useState<string | File | null>(null);
  const [profileCropSource, setProfileCropSource] = useState<string | File | null>(null);
  const lastRawKtpRef = useRef<string | File | null>(null);
  const lastRawProfileRef = useRef<string | File | null>(null);

  const handleSelectKtp = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    lastRawKtpRef.current = file;
    setKtpCropSource(file);
    e.target.value = '';
  };

  const handleSelectProfile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (setFotoProfilUrl) {
      lastRawProfileRef.current = file;
      setProfileCropSource(file);
      e.target.value = '';
    } else {
      onUploadFile(e, 'profil');
    }
  };

  const handleSkipKtpCrop = async () => {
    const src = ktpCropSource;
    setKtpCropSource(null);
    if (!src) return;
    if (typeof src === 'string') {
      setFotoKtpUrl(src);
    } else {
      try {
        setFotoKtpUrl(await compressImageFile(src, 1400, 1000, 0.88));
      } catch {
        /* ignore */
      }
    }
  };

  const handleSkipProfileCrop = async () => {
    const src = profileCropSource;
    setProfileCropSource(null);
    if (!src || !setFotoProfilUrl) return;
    if (typeof src === 'string') {
      setFotoProfilUrl(src);
    } else {
      try {
        setFotoProfilUrl(await compressImageFile(src, 600, 600, 0.85));
      } catch {
        /* ignore */
      }
    }
  };

  const handleConfirmKtpCrop = (res: ImageCropResult) => {
    setKtpCropSource(null);
    setFotoKtpUrl(res.croppedDataUrl);
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
          Unggah Foto Profil &amp; Foto e-KTP (Format JPEG/PNG) *
        </h4>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Kedua berkas wajib diunggah dan dapat dipotong (crop) agar rapi saat dicetak ke kartu e-KTA.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* 1. Upload Foto Profil */}
        <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
          <div
            onClick={() =>
              fotoProfilUrl && setFotoProfilUrl && setProfileCropSource(lastRawProfileRef.current || fotoProfilUrl)
            }
            title={fotoProfilUrl ? 'Klik untuk potong / crop pasfoto profil' : undefined}
            className={`w-16 h-20 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 ${
              fotoProfilUrl ? 'cursor-pointer hover:ring-2 hover:ring-[#1A3282]' : ''
            }`}
          >
            {resolveImageUrl(fotoProfilUrl) ? (
              <img src={resolveImageUrl(fotoProfilUrl)} alt="Profil" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[10px] font-bold text-slate-400 text-center px-1">Pasfoto</span>
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Pasfoto Profil Kader *</div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  fotoProfilUrl
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                {fotoProfilUrl ? 'Sudah diunggah' : 'Wajib'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer">
                <span>{fotoProfilUrl ? 'Ganti Foto Profil' : 'Pilih Foto Profil'}</span>
                <input type="file" accept="image/*" onChange={handleSelectProfile} className="hidden" />
              </label>
              {fotoProfilUrl && setFotoProfilUrl && (
                <button
                  type="button"
                  onClick={() => setProfileCropSource(lastRawProfileRef.current || fotoProfilUrl)}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#1A3282] hover:bg-[#21409A] text-white text-[11px] font-bold cursor-pointer transition-colors"
                >
                  Potong / Crop
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2. Upload Foto KTP */}
        <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
          <div
            onClick={() => fotoKtpUrl && setKtpCropSource(lastRawKtpRef.current || fotoKtpUrl)}
            title={fotoKtpUrl ? 'Klik untuk potong / crop foto KTP' : undefined}
            className={`w-24 h-16 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 ${
              fotoKtpUrl ? 'cursor-pointer hover:ring-2 hover:ring-[#1A3282]' : ''
            }`}
          >
            {resolveImageUrl(fotoKtpUrl) ? (
              <img src={resolveImageUrl(fotoKtpUrl)} alt="KTP" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[10px] font-bold text-slate-400 text-center px-1">Foto KTP</span>
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Berkas Foto e-KTP *</div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  fotoKtpUrl
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                {fotoKtpUrl ? 'Sudah diunggah' : 'Wajib'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer">
                <span>{fotoKtpUrl ? 'Ganti Foto KTP' : 'Pilih Foto KTP'}</span>
                <input type="file" accept="image/*" onChange={handleSelectKtp} className="hidden" />
              </label>
              {fotoKtpUrl && (
                <button
                  type="button"
                  onClick={() => setKtpCropSource(lastRawKtpRef.current || fotoKtpUrl)}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#1A3282] hover:bg-[#21409A] text-white text-[11px] font-bold cursor-pointer transition-colors"
                >
                  Potong / Crop
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Crop KTP */}
      <ImageCropperModal
        mode="ktp"
        isOpen={Boolean(ktpCropSource)}
        imageSource={ktpCropSource}
        primaryButtonText="Simpan Hasil Crop KTP"
        showOcrButton={false}
        showSkipCropButton={true}
        onConfirmCrop={handleConfirmKtpCrop}
        onSkipCrop={handleSkipKtpCrop}
        onCancel={() => setKtpCropSource(null)}
      />

      {/* Modal Crop Pasfoto Profil */}
      <ImageCropperModal
        mode="profile"
        isOpen={Boolean(profileCropSource)}
        imageSource={profileCropSource}
        primaryButtonText="Simpan Pasfoto Profil"
        showSkipCropButton={true}
        onConfirmCrop={(res) => {
          setProfileCropSource(null);
          setFotoProfilUrl?.(res.croppedDataUrl);
        }}
        onSkipCrop={handleSkipProfileCrop}
        onCancel={() => setProfileCropSource(null)}
      />
    </div>
  );
};
