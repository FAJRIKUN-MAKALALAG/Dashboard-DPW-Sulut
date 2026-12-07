import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { PwaQrCodeTab } from './PwaQrCodeTab';

interface InstallPwaModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIos: boolean;
  isAndroid: boolean;
  isInAppBrowser?: boolean;
  isQrInstallMode?: boolean;
  onTriggerInstall: () => Promise<'accepted' | 'dismissed' | 'manual'>;
}

type InstallTabKey = 'android' | 'ios' | 'desktop' | 'qr';

export const InstallPwaModal: React.FC<InstallPwaModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIos,
  isAndroid,
  isInAppBrowser = false,
  isQrInstallMode = false,
  onTriggerInstall,
}) => {
  const [activeTab, setActiveTab] = useState<InstallTabKey>('android');
  const [installSuccess, setInstallSuccess] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (isIos) {
      setActiveTab('ios');
    } else if (isAndroid) {
      setActiveTab('android');
    } else {
      setActiveTab('desktop');
    }
    setInstallSuccess(false);
  }, [isIos, isAndroid, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNativeInstall = async () => {
    setIsInstalling(true);
    try {
      const res = await onTriggerInstall();
      if (res === 'accepted') {
        setInstallSuccess(true);
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    } finally {
      setIsInstalling(false);
    }
  };

  const tabs: Array<{ key: InstallTabKey; label: string }> = [
    { key: 'android', label: 'Android' },
    { key: 'ios', label: 'iPhone' },
    { key: 'desktop', label: 'Desktop' },
    { key: 'qr', label: 'QR Code' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/55 backdrop-blur-[1px] animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-pwa-modal-title"
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-[3px] border-t-[#1A3282] dark:border-t-[#21409A] shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] pb-safe sm:pb-0 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean White Header (Dashboard Theme) */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-1.5 flex items-center justify-center shrink-0">
              <img
                src="/icons/apple-touch-icon.png"
                alt="Logo NasDem Sulut"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  id="install-pwa-modal-title"
                  className="text-sm sm:text-base font-heading font-bold text-slate-900 dark:text-white tracking-tight truncate"
                >
                  Pasang Aplikasi NasDem Sulut
                </h3>
                {isInstalled ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                    Terpasang
                  </span>
                ) : isInstallable ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#1A3282]/10 dark:bg-blue-500/20 text-[#1A3282] dark:text-blue-300 border border-[#1A3282]/20 dark:border-blue-500/30">
                    Siap Pasang
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Aplikasi Web Resmi (PWA) · DPW Partai NasDem Sulut
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="px-5 pt-3.5 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-[#1A3282] text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          {installSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
              Aplikasi berhasil dipasang. Ikon NasDem Sulut kini tersedia di layar utama perangkat Anda.
            </div>
          )}

          {isInstalled && activeTab !== 'qr' && !installSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300">
              Aplikasi <strong>NasDem Sulut</strong> sudah terpasang dan berjalan di perangkat ini. Anda tetap bisa membagikan QR Code melalui tab <strong>QR Code</strong>.
            </div>
          )}

          {isInAppBrowser && (activeTab === 'android' || activeTab === 'ios') && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Buka di Browser Utama:</strong> Tautan ini sedang terbuka di browser internal aplikasi (WhatsApp/Scanner). Ketuk menu <strong>⋮</strong> atau ikon Bagikan lalu pilih{' '}
              <strong>{isIos ? 'Buka di Safari' : 'Buka di Chrome'}</strong> agar tombol pemasangan muncul.
            </div>
          )}

          {/* TAB 1: ANDROID */}
          {activeTab === 'android' && (
            <div className="space-y-3.5 animate-in fade-in duration-150">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={handleNativeInstall}
                  disabled={isInstalling}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-semibold shadow-2xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isInstalling ? 'Menyiapkan Pemasangan...' : 'Download & Pasang Aplikasi Sekarang'}
                </button>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Panduan Pasang di Android (Chrome)
                </div>
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {[
                    <>Pastikan tautan terbuka di browser <strong>Google Chrome</strong>.</>,
                    <>Ketuk tombol <strong>Download &amp; Pasang</strong> di atas, atau ketuk ikon <strong>Titik Tiga (⋮)</strong> di pojok kanan atas Chrome.</>,
                    <>Pilih menu <strong>&ldquo;Instal aplikasi&rdquo;</strong> atau <strong>&ldquo;Tambahkan ke Layar Utama&rdquo;</strong>.</>,
                    <>Ketuk <strong>&ldquo;Instal&rdquo;</strong> untuk menambahkan ikon <strong>NasDem Sulut</strong> ke HP Anda.</>,
                  ].map((stepText, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#1A3282] text-white text-[11px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="leading-relaxed">{stepText}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: IPHONE */}
          {activeTab === 'ios' && (
            <div className="space-y-3.5 animate-in fade-in duration-150">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                <strong>Khusus iPhone / iPad:</strong> Pastikan halaman dibuka lewat browser bawaan <strong>Safari</strong> (jika dari WhatsApp/Kamera, pilih buka di Safari).
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Panduan Pasang di iPhone (Safari)
                </div>
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {[
                    <>Ketuk tombol <strong>Bagikan / Share</strong> (ikon kotak panah ke atas <span className="font-mono font-bold bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-[11px]">⎋</span> di bawah layar Safari).</>,
                    <>Gulir ke bawah lalu ketuk <strong>&ldquo;Tambah ke Layar Utama&rdquo;</strong> (<em>Add to Home Screen</em>).</>,
                    <>Pastikan nama shortcut <strong>&ldquo;NasDem Sulut&rdquo;</strong>, lalu ketuk <strong>&ldquo;Tambah&rdquo;</strong> di pojok kanan atas.</>,
                    <>Ikon aplikasi <strong>NasDem Sulut</strong> langsung tampil di layar utama iPhone Anda.</>,
                  ].map((stepText, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#1A3282] text-white text-[11px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="leading-relaxed">{stepText}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DESKTOP */}
          {activeTab === 'desktop' && (
            <div className="space-y-3.5 animate-in fade-in duration-150">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={handleNativeInstall}
                  disabled={isInstalling}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-semibold shadow-2xs cursor-pointer transition-colors disabled:opacity-60"
                >
                  {isInstalling ? 'Menyiapkan Pemasangan...' : 'Install Aplikasi di Komputer / Laptop'}
                </button>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Panduan Pasang di Laptop / PC (Chrome / Edge)
                </div>
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {[
                    <>Klik tombol <strong>Install Aplikasi</strong> di atas, atau klik ikon Install di ujung kanan bilah alamat URL browser.</>,
                    <>Pilih <strong>&ldquo;Instal&rdquo;</strong> agar aplikasi terbuka dalam jendela mandiri dan tersimpan di Desktop / Start Menu.</>,
                  ].map((stepText, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#1A3282] text-white text-[11px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="leading-relaxed">{stepText}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: QR CODE */}
          {activeTab === 'qr' && <PwaQrCodeTab />}
        </div>

        {/* Clean Footer */}
        <div className="px-5 py-3 bg-slate-50/80 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            DPW Partai NasDem Sulawesi Utara
          </span>
          <button
            type="button"
            onClick={onClose}
            className={
              isQrInstallMode
                ? 'px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#1A3282] hover:bg-[#21409A] text-white transition-colors cursor-pointer shrink-0'
                : 'btn-white px-4 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0'
            }
          >
            {isQrInstallMode ? 'Lanjut ke Login' : 'Tutup'}
          </button>
        </div>
      </div>
    </div>
  );
};
