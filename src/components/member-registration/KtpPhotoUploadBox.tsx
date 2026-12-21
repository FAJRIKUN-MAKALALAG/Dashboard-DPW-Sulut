import React, { useCallback, useRef, useState } from 'react';
import { IdCard, Upload, Crop, Trash2, CheckCircle2, ArrowRight } from 'lucide-react';
import { compressImageFile, resolveImageUrl } from '../../utils/imageUtils';
import { useImageDropZone } from '../../hooks/useImageDropZone';
import { ImageCropperModal, ImageCropResult } from '../ui/ImageCropperModal';

interface KtpPhotoUploadBoxProps {
  fotoKtpUrl: string;
  onChangeFotoKtp: (url: string) => void;
  onClearKtp: () => void;
  onProceedNext?: () => void;
}

export const KtpPhotoUploadBox: React.FC<KtpPhotoUploadBoxProps> = ({
  fotoKtpUrl,
  onChangeFotoKtp,
  onClearKtp,
  onProceedNext,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastRawSourceRef = useRef<string | File | null>(null);
  const [cropSource, setCropSource] = useState<string | File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const openKtpFile = useCallback((file: File) => {
    lastRawSourceRef.current = file;
    setCropSource(file);
  }, []);

  const ktpDrop = useImageDropZone(openKtpFile);

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    openKtpFile(file);
    e.target.value = '';
  };

  const handleSkipCrop = async () => {
    const src = cropSource;
    setCropSource(null);
    if (!src) return;
    setIsProcessing(true);
    try {
      if (typeof src === 'string') {
        onChangeFotoKtp(src);
      } else {
        const compressed = await compressImageFile(src, 1400, 1000, 0.86);
        onChangeFotoKtp(compressed);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmCrop = (res: ImageCropResult) => {
    setCropSource(null);
    onChangeFotoKtp(res.croppedKtpDataUrl || res.croppedDataUrl);
  };

  return (
    <div
      {...ktpDrop.dropZoneProps}
      className={`relative p-4 sm:p-5 rounded-2xl border-2 transition-all space-y-4 ${
        ktpDrop.isDraggingOver
          ? 'border-dashed border-[#1A3282] dark:border-amber-400 bg-blue-50/80 dark:bg-blue-950/30 ring-2 ring-[#1A3282]/20'
          : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60'
      }`}
    >
      {ktpDrop.isDraggingOver && (
        <div className="absolute inset-0 z-20 rounded-2xl bg-[#1A3282]/90 text-white flex flex-col items-center justify-center gap-1.5 pointer-events-none">
          <Upload className="w-7 h-7 animate-bounce" />
          <span className="text-sm font-bold">Lepaskan Foto e-KTP di sini</span>
          <span className="text-[11px] text-blue-100">Otomatis terbuka untuk potong / simpan foto</span>
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#1A3282] text-white flex items-center justify-center shrink-0">
            <IdCard className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Unggah Foto e-KTP (Opsional)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Unggah berkas foto KTP dengan jelas. Data NIK dan biodata diisi manual di tahap berikutnya agar 100% akurat.
            </p>
          </div>
        </div>
      </div>

      {resolveImageUrl(fotoKtpUrl) ? (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 flex items-center justify-center max-h-56">
            <img
              src={resolveImageUrl(fotoKtpUrl)}
              alt="Foto e-KTP"
              className="max-h-56 w-auto object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Foto e-KTP siap dilampirkan</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCropSource(lastRawSourceRef.current || fotoKtpUrl)}
                className="btn-white px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Potong</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-white px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Ganti Foto</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  lastRawSourceRef.current = null;
                  onClearKtp();
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
              {onProceedNext && (
                <button
                  type="button"
                  onClick={onProceedNext}
                  className="px-4 py-1.5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Lanjut Isi NIK &amp; Biodata</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1A3282] dark:hover:border-slate-500 rounded-2xl p-6 sm:p-8 text-center bg-white dark:bg-slate-900 cursor-pointer transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mx-auto flex items-center justify-center mb-2.5">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white">
            {isProcessing ? 'Memproses gambar...' : 'Klik atau Seret & Lepas (Drag & Drop) Foto e-KTP di sini'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Format JPG / PNG / WebP · Anda dapat memotong (crop) foto setelah dipilih atau dijatuhkan.
          </p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleSelectFile}
      />

      <ImageCropperModal
        mode="ktp"
        isOpen={Boolean(cropSource)}
        imageSource={cropSource}
        title="Sesuaikan & Potong Foto e-KTP"
        subtitle="Atur area kartu KTP agar tampak rapi sebelum disimpan."
        primaryButtonText="Simpan Foto e-KTP"
        showSkipCropButton={true}
        onConfirmCrop={handleConfirmCrop}
        onSkipCrop={handleSkipCrop}
        onCancel={() => setCropSource(null)}
      />
    </div>
  );
};
