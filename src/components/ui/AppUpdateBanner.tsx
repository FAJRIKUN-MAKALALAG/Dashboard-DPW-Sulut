import React from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';

interface AppUpdateBannerProps {
  visible: boolean;
  isReloading: boolean;
  latestVersion: string | null;
  onReloadNow: () => void;
}

export const AppUpdateBanner: React.FC<AppUpdateBannerProps> = ({
  visible,
  isReloading,
  latestVersion,
  onReloadNow,
}) => {
  if (!visible && !isReloading) return null;

  return (
    <div className="no-print fixed top-3 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100%-1.5rem)] max-w-md animate-in fade-in slide-in-from-top-3 duration-200">
      <div className="rounded-xl bg-[#1A3282] text-white border border-white/15 shadow-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            {isReloading ? (
              <RefreshCw className="w-3.5 h-3.5 text-[#FFDD00] animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#FFDD00]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold leading-tight truncate">
              {isReloading
                ? `Memperbarui ke versi ${latestVersion ? `v${latestVersion}` : 'terbaru'}...`
                : `Versi baru tersedia (${latestVersion ? `v${latestVersion}` : 'Update'})`}
            </p>
            <p className="text-[11px] text-blue-100/90 leading-tight truncate">
              {isReloading
                ? 'Halaman akan dimuat ulang otomatis.'
                : 'Klik muat ulang jika Anda sudah selesai mengisi form.'}
            </p>
          </div>
        </div>

        {!isReloading && (
          <button
            type="button"
            onClick={onReloadNow}
            className="px-3 py-1.5 rounded-lg bg-[#FFDD00] hover:bg-amber-300 text-slate-900 text-xs font-bold shrink-0 cursor-pointer transition-colors"
          >
            Muat Ulang
          </button>
        )}
      </div>
    </div>
  );
};
