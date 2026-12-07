import React, { useCallback, useEffect, useState } from 'react';
import { DppConnectionStatus, dppEktaService } from '../../dpp-ekta/dppEktaService';

export const AdminPanelDppConnectionCard: React.FC = () => {
  const [connStatus, setConnStatus] = useState<DppConnectionStatus | null>(null);
  const [checkingConn, setCheckingConn] = useState<boolean>(false);

  const handleCheckStatus = useCallback(async () => {
    setCheckingConn(true);
    try {
      const status = await dppEktaService.getStatus();
      setConnStatus(status);
    } catch {
      setConnStatus({
        configured: false,
        connected: false,
        message: 'Gagal memeriksa koneksi ke server backend.',
      });
    } finally {
      setCheckingConn(false);
    }
  }, []);

  useEffect(() => {
    handleCheckStatus();
  }, [handleCheckStatus]);

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xs sm:text-sm font-heading font-bold text-slate-900 dark:text-white">
            Koneksi Akun DPP Partai NasDem (e-KTA)
          </h2>
          {connStatus?.connected ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Terhubung ({connStatus.adminEmail})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              {checkingConn ? 'Memeriksa koneksi...' : connStatus?.message || 'Belum Terhubung'}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Terpadu langsung dengan database anggota DPW Sulut, pencatatan kader perekrut &amp; ketua langsung, serta penerbitan e-KTA resmi di{' '}
          <span className="font-mono font-semibold text-[#1A3282] dark:text-blue-400">
            digital.partainasdem.id
          </span>
          .
        </p>
      </div>

      <button
        type="button"
        onClick={handleCheckStatus}
        disabled={checkingConn}
        className="px-4 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold self-start sm:self-auto cursor-pointer transition-colors shrink-0 disabled:opacity-60 shadow-2xs"
      >
        {checkingConn ? 'Memeriksa...' : 'Cek Koneksi DPP'}
      </button>
    </section>
  );
};
