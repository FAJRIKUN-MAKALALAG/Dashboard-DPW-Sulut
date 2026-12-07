import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const PRODUCTION_INSTALL_URL = 'https://digital.nasdemsulut.io/?install=1';

function getDefaultInstallUrl(): string {
  return PRODUCTION_INSTALL_URL;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export const PwaQrCodeTab: React.FC = () => {
  const [targetUrl, setTargetUrl] = useState<string>(() => getDefaultInstallUrl());
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');
  const [qrDownloadUrl, setQrDownloadUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const normalizedUrl = targetUrl.trim() || PRODUCTION_INSTALL_URL;
  const isLocalOrHttp =
    normalizedUrl.startsWith('http://') ||
    normalizedUrl.includes('localhost') ||
    normalizedUrl.includes('127.0.0.1');

  useEffect(() => {
    let cancelled = false;

    const generateQr = async () => {
      try {
        setQrError(null);
        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, normalizedUrl, {
          width: 360,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#1A3282',
            light: '#FFFFFF',
          },
        });

        if (cancelled) return;
        setQrPreviewUrl(qrCanvas.toDataURL('image/png'));

        // Buat versi PNG siap cetak/bagikan dengan label NasDem Sulut yang bersih
        const cardCanvas = document.createElement('canvas');
        cardCanvas.width = 480;
        cardCanvas.height = 590;
        const ctx = cardCanvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, cardCanvas.width, cardCanvas.height);

        // Garis aksen biru NasDem di atas
        ctx.fillStyle = '#1A3282';
        ctx.fillRect(0, 0, cardCanvas.width, 10);

        // Judul kartu
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 22px Poppins, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NASDEM DIGITAL SULUT', cardCanvas.width / 2, 54);

        ctx.fillStyle = '#64748B';
        ctx.font = '500 14px Poppins, system-ui, sans-serif';
        ctx.fillText('DPW Partai NasDem Sulawesi Utara', cardCanvas.width / 2, 78);

        // Bingkai QR halus
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, 50, 104, 380, 380, 20);
        ctx.stroke();

        ctx.drawImage(qrCanvas, 60, 114, 360, 360);

        // Keterangan bawah
        ctx.fillStyle = '#1A3282';
        ctx.font = 'bold 16px Poppins, system-ui, sans-serif';
        ctx.fillText('Scan QR untuk Pasang Aplikasi', cardCanvas.width / 2, 524);

        ctx.fillStyle = '#64748B';
        ctx.font = '400 12px monospace';
        const displayUrl =
          normalizedUrl.length > 48 ? `${normalizedUrl.slice(0, 45)}...` : normalizedUrl;
        ctx.fillText(displayUrl, cardCanvas.width / 2, 552);

        if (!cancelled) {
          setQrDownloadUrl(cardCanvas.toDataURL('image/png'));
        }
      } catch {
        if (!cancelled) {
          setQrError('Gagal membuat QR Code. Periksa format URL tujuan.');
        }
      }
    };

    generateQr();
    return () => {
      cancelled = true;
    };
  }, [normalizedUrl]);

  const handleDownloadQr = () => {
    const href = qrDownloadUrl || qrPreviewUrl;
    if (!href) return;
    const link = document.createElement('a');
    link.href = href;
    link.download = 'qr-install-nasdem-sulut.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(normalizedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* abaikan */
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-5 flex flex-col items-center text-center">
        <div className="w-52 h-52 rounded-2xl bg-white border border-slate-200 p-3 flex items-center justify-center shadow-2xs">
          {qrError ? (
            <span className="text-xs text-rose-600 px-3">{qrError}</span>
          ) : qrPreviewUrl ? (
            <img
              src={qrPreviewUrl}
              alt="QR Code Pasang Aplikasi NasDem Sulut"
              className="w-full h-full object-contain"
            />
          ) : (
            <span className="text-xs text-slate-400">Menyiapkan QR Code...</span>
          )}
        </div>

        <div className="mt-3 space-y-0.5">
          <div className="text-xs font-heading font-bold text-slate-900 dark:text-white">
            Scan untuk Membuka Halaman Download PWA
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Saat discan dengan kamera HP (Android &amp; iPhone), layar pemasangan aplikasi langsung terbuka otomatis.
          </p>
        </div>
      </div>

      {/* URL Tujuan QR */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="pwa-qr-target-url"
            className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            Tautan Tujuan QR
          </label>
          {normalizedUrl !== PRODUCTION_INSTALL_URL && (
            <button
              type="button"
              onClick={() => setTargetUrl(PRODUCTION_INSTALL_URL)}
              className="text-[11px] font-semibold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
            >
              Pakai Link Produksi
            </button>
          )}
        </div>
        <input
          id="pwa-qr-target-url"
          type="url"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
          placeholder={PRODUCTION_INSTALL_URL}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#1A3282] dark:focus:border-blue-500"
        />
        {isLocalOrHttp && (
          <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-lg px-2.5 py-1.5">
            Saat ini mengarah ke alamat lokal/HTTP. Untuk QR yang dibagikan atau dicetak, pastikan memakai alamat HTTPS produksi (mis.{' '}
            <span className="font-mono font-semibold">{PRODUCTION_INSTALL_URL}</span>).
          </p>
        )}
      </div>

      {/* Tombol Unduh PNG & Salin Link */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadQr}
          disabled={!qrDownloadUrl && !qrPreviewUrl}
          className="py-2.5 px-4 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
        >
          Unduh QR Code (PNG)
        </button>
        <button
          type="button"
          onClick={handleCopyUrl}
          className="btn-white py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer"
        >
          {copied ? 'Link Tersalin' : 'Salin Link Install'}
        </button>
      </div>
    </div>
  );
};
