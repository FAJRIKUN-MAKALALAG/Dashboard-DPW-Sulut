import React from 'react';

interface DppEktaStep1IdentityFieldsProps {
  nik: string;
  setNik: (v: string) => void;
  cleanNik: string;
  namaLengkap: string;
  setNamaLengkap: (v: string) => void;
  nomorHP: string;
  setNomorHP: (v: string) => void;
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
}

export const DppEktaStep1IdentityFields: React.FC<DppEktaStep1IdentityFieldsProps> = ({
  nik,
  setNik,
  cleanNik,
  namaLengkap,
  setNamaLengkap,
  nomorHP,
  setNomorHP,
  checkingNikStatus,
  nikDppCheckInfo,
  setNikDppCheckInfo,
  onCheckNikInDpp,
  onSyncExistingEkta,
  isSyncingExisting,
  manualEktaInput,
  setManualEktaInput,
}) => {
  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          2. Data Diri Anggota
        </h4>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-6 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              NIK (16 Digit) *
            </label>
            <span
              className={`text-xs font-mono font-bold ${
                cleanNik.length === 16 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
              }`}
            >
              {cleanNik.length}/16
            </span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={16}
              value={nik}
              onChange={(e) => {
                setNik(e.target.value.replace(/[^0-9]/g, ''));
                setNikDppCheckInfo(null);
              }}
              placeholder="Ketik 16 angka NIK KTP"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono font-bold text-slate-900 dark:text-white"
              required
            />
            <button
              type="button"
              onClick={onCheckNikInDpp}
              disabled={checkingNikStatus || cleanNik.length < 9}
              className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs sm:text-sm font-bold cursor-pointer hover:bg-slate-800 disabled:opacity-50 shrink-0"
            >
              {checkingNikStatus ? 'Cek...' : 'Cek NIK'}
            </button>
          </div>

          {nikDppCheckInfo?.checked && (
            <div
              className={`text-xs font-semibold mt-1 ${
                nikDppCheckInfo.existsInDpp
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {nikDppCheckInfo.existsInDpp
                ? 'NIK ini sudah terdaftar dan memiliki e-KTA.'
                : 'NIK belum terdaftar, silakan lanjutkan pendaftaran.'}
            </div>
          )}
        </div>

        <div className="md:col-span-6 space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            Nama Lengkap (Sesuai KTP) *
          </label>
          <input
            type="text"
            value={namaLengkap}
            onChange={(e) => setNamaLengkap(e.target.value)}
            placeholder="Ketik nama lengkap sesuai KTP"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white"
            required
          />
        </div>

        <div className="md:col-span-6 space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
            Nomor HP / WhatsApp <span className="text-xs font-normal text-slate-400">(Opsional)</span>
          </label>
          <input
            type="tel"
            inputMode="tel"
            value={nomorHP}
            onChange={(e) => setNomorHP(e.target.value)}
            placeholder="Contoh: 0812xxxxxxxx"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {nikDppCheckInfo?.checked && nikDppCheckInfo.existsInDpp && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 space-y-3">
          <div>
            <h5 className="text-sm font-bold text-amber-950 dark:text-amber-200">
              NIK Sudah Terdaftar — Tidak Perlu Daftar Ulang
            </h5>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/80 mt-1">
              Data anggota ini sudah memiliki e-KTA. Tekan tombol di bawah untuk langsung menyimpannya.
            </p>
          </div>

          <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 flex flex-wrap items-center gap-2">
              <span className="text-slate-600 dark:text-slate-400">Nomor e-KTA:</span>
              {nikDppCheckInfo.nomorEktaDpp || manualEktaInput ? (
                <span className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-mono text-sm font-black text-[#1A3282] dark:text-amber-200 tracking-wider">
                  {nikDppCheckInfo.nomorEktaDpp || manualEktaInput}
                </span>
              ) : (
                <input
                  type="text"
                  maxLength={20}
                  value={manualEktaInput || ''}
                  onChange={(e) => setManualEktaInput?.(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Ketik 16 digit e-KTA"
                  className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-mono text-sm font-bold text-slate-900 dark:text-white min-w-[200px]"
                />
              )}
            </div>

            <button
              type="button"
              onClick={onSyncExistingEkta}
              disabled={isSyncingExisting || (!nikDppCheckInfo.nomorEktaDpp && !manualEktaInput?.trim())}
              className="px-4 py-2.5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-50 transition-colors shrink-0"
            >
              {isSyncingExisting ? 'Menyimpan...' : 'Simpan & Sinkronkan e-KTA'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
