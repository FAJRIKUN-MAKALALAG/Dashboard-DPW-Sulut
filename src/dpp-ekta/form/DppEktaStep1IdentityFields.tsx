import React from 'react';

interface DppEktaStep1IdentityFieldsProps {
  nik: string;
  setNik: (v: string) => void;
  cleanNik: string;
  namaLengkap: string;
  setNamaLengkap: (v: string) => void;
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
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
      <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
          Identitas Utama Sesuai KTP
        </h4>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          NIK 16 digit otomatis membantu mengisi Tanggal Lahir, Jenis Kelamin, dan Kabupaten/Kota pada tahap berikutnya.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-6 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              NIK Sesuai KTP (16 Digit) *
            </label>
            <span
              className={`text-[10px] font-mono font-bold ${
                cleanNik.length === 16 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
              }`}
            >
              {cleanNik.length}/16 digit
            </span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={16}
              value={nik}
              onChange={(e) => {
                setNik(e.target.value.replace(/[^0-9]/g, ''));
                setNikDppCheckInfo(null);
              }}
              placeholder="Contoh: 7106033003050011"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white"
              required
            />
            <button
              type="button"
              onClick={onCheckNikInDpp}
              disabled={checkingNikStatus || cleanNik.length < 9}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold cursor-pointer hover:bg-slate-800 disabled:opacity-50 shrink-0"
            >
              {checkingNikStatus ? 'Mengecek...' : 'Cek NIK di DPP'}
            </button>
          </div>

          {nikDppCheckInfo?.checked && (
            <div
              className={`text-[11px] font-semibold mt-1 ${
                nikDppCheckInfo.existsInDpp
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {nikDppCheckInfo.existsInDpp
                ? 'Status DPP: NIK ini SUDAH TERDAFTAR di database Digital NasDem Pusat.'
                : 'Status DPP: NIK BELUM terdaftar di DPP Pusat dan siap diterbitkan e-KTA baru.'}
            </div>
          )}
        </div>

        <div className="md:col-span-6 space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Nama Lengkap Sesuai KTP *
          </label>
          <input
            type="text"
            value={namaLengkap}
            onChange={(e) => setNamaLengkap(e.target.value)}
            placeholder="Masukkan nama lengkap sesuai KTP"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
            required
          />
        </div>
      </div>

      {nikDppCheckInfo?.checked && nikDppCheckInfo.existsInDpp && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 space-y-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h5 className="text-xs font-bold text-amber-950 dark:text-amber-200">
                NIK Sudah Terdaftar di DPP Pusat
              </h5>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 font-bold">
                PUSAT
              </span>
            </div>
            <p className="text-[11px] text-amber-800/90 dark:text-amber-300/80 leading-relaxed mt-1">
              Data anggota sudah tercatat di basis data DPP Partai NasDem. <strong>Tidak perlu mendaftar ulang</strong>. Sistem dapat langsung menarik e-KTA resmi dan menyinkronkannya ke database DPW Sulut.
            </p>
          </div>

          <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-600 dark:text-slate-400">Nomor e-KTA Resmi:</span>
              {nikDppCheckInfo.nomorEktaDpp || manualEktaInput ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-mono text-xs font-black text-[#1A3282] dark:text-amber-200 tracking-wider">
                    {nikDppCheckInfo.nomorEktaDpp || manualEktaInput}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                    Terdeteksi dari DPP
                  </span>
                </div>
              ) : (
                <input
                  type="text"
                  maxLength={20}
                  value={manualEktaInput || ''}
                  onChange={(e) => setManualEktaInput?.(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Ketik 16 digit e-KTA"
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-mono text-xs font-bold text-slate-900 dark:text-white min-w-[200px]"
                />
              )}
            </div>

            <button
              type="button"
              onClick={onSyncExistingEkta}
              disabled={isSyncingExisting || (!nikDppCheckInfo.nomorEktaDpp && !manualEktaInput?.trim())}
              className="px-4 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white font-bold text-xs cursor-pointer disabled:opacity-50 transition-colors shrink-0"
            >
              {isSyncingExisting ? 'Menyinkronkan...' : 'Tarik & Masukkan ke Data Diri'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
