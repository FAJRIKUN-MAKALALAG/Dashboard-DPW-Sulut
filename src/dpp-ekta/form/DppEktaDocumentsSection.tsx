import React, { useState, useRef, useCallback } from 'react';
import { Upload } from 'lucide-react';
import { compressImageFile, resolveImageUrl } from '../../utils/imageUtils';
import { useImageDropZone } from '../../hooks/useImageDropZone';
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

  const openKtpFile = useCallback((file: File) => {
    lastRawKtpRef.current = file;
    setKtpCropSource(file);
  }, []);

  const openProfileFile = useCallback(
    async (file: File) => {
      if (setFotoProfilUrl) {
        lastRawProfileRef.current = file;
        setProfileCropSource(file);
        return;
      }
      try {
        await compressImageFile(file, 600, 600, 0.85);
      } catch {
        /* ignore */
      }
    },
    [setFotoProfilUrl]
  );

  const profileDrop = useImageDropZone(openProfileFile);
  const ktpDrop = useImageDropZone(openKtpFile);

  const handleSelectKtp = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    openKtpFile(file);
    e.target.value = '';
  };

  const handleSelectProfile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (setFotoProfilUrl) {
      openProfileFile(file);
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
      <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          1. Foto Profil &amp; Foto KTP *
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Pilih berkas atau seret &amp; lepas (drag &amp; drop) pasfoto wajah dan foto KTP yang jelas.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* 1. Upload Foto Profil */}
        <div
          {...profileDrop.dropZoneProps}
          className={`relative p-3.5 rounded-xl border-2 transition-all flex items-center gap-3.5 ${
            profileDrop.isDraggingOver
              ? 'border-dashed border-[#1A3282] dark:border-amber-400 bg-blue-50/80 dark:bg-blue-950/30 ring-2 ring-[#1A3282]/20'
              : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
          }`}
        >
          {profileDrop.isDraggingOver && (
            <div className="absolute inset-0 z-10 rounded-xl bg-[#1A3282]/90 text-white flex flex-col items-center justify-center gap-1 pointer-events-none">
              <Upload className="w-5 h-5 animate-bounce" />
              <span className="text-xs font-bold">Lepaskan Pasfoto di sini</span>
            </div>
          )}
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
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">Pasfoto Profil *</div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  fotoProfilUrl
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                {fotoProfilUrl ? 'Sudah ada' : 'Wajib'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">
                <span>{fotoProfilUrl ? 'Ganti Foto' : 'Pilih Pasfoto'}</span>
                <input type="file" accept="image/*" onChange={handleSelectProfile} className="hidden" />
              </label>
              {fotoProfilUrl && setFotoProfilUrl && (
                <button
                  type="button"
                  onClick={() => setProfileCropSource(lastRawProfileRef.current || fotoProfilUrl)}
                  className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Potong
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Klik tombol atau seret gambar (drag &amp; drop) ke kotak ini.
            </p>
          </div>
        </div>

        {/* 2. Upload Foto KTP */}
        <div
          {...ktpDrop.dropZoneProps}
          className={`relative p-3.5 rounded-xl border-2 transition-all flex items-center gap-3.5 ${
            ktpDrop.isDraggingOver
              ? 'border-dashed border-[#1A3282] dark:border-amber-400 bg-blue-50/80 dark:bg-blue-950/30 ring-2 ring-[#1A3282]/20'
              : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
          }`}
        >
          {ktpDrop.isDraggingOver && (
            <div className="absolute inset-0 z-10 rounded-xl bg-[#1A3282]/90 text-white flex flex-col items-center justify-center gap-1 pointer-events-none">
              <Upload className="w-5 h-5 animate-bounce" />
              <span className="text-xs font-bold">Lepaskan Foto KTP di sini</span>
            </div>
          )}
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
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">Foto KTP *</div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  fotoKtpUrl
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                {fotoKtpUrl ? 'Sudah ada' : 'Wajib'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">
                <span>{fotoKtpUrl ? 'Ganti Foto KTP' : 'Pilih Foto KTP'}</span>
                <input type="file" accept="image/*" onChange={handleSelectKtp} className="hidden" />
              </label>
              {fotoKtpUrl && (
                <button
                  type="button"
                  onClick={() => setKtpCropSource(lastRawKtpRef.current || fotoKtpUrl)}
                  className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Potong
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Klik tombol atau seret gambar (drag &amp; drop) ke kotak ini.
            </p>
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
