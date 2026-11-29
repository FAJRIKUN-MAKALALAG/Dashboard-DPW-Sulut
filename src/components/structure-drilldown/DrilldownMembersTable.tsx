import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Member } from '../../types';
import { getDewanWilayahInfo } from '../../utils/structureReadinessUtils';
import { isDefinitiveLeader } from '../../utils/jobMatchingUtils';
import { getInitials, getAvatarColor, resolveImageUrl } from '../../utils/imageUtils';

interface DrilldownMembersTableProps {
  paginatedList: Member[];
  totalCount: number;
  startIndex: number;
}

export const DrilldownMembersTable: React.FC<DrilldownMembersTableProps> = ({
  paginatedList,
  totalCount,
  startIndex,
}) => {
  if (totalCount === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Belum ada data pengurus ber-SK pada filter ini
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Data akan otomatis terisi saat pengurus yang mengeluarkan SK didaftarkan ke sistem.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
            <th className="p-3 w-12 text-center">No</th>
            <th className="p-3">Nama Lengkap &amp; NIK</th>
            <th className="p-3">Organ &amp; Jabatan SK</th>
            <th className="p-3">SK Resmi</th>
            <th className="p-3">Kode Referral</th>
            <th className="p-3">Domisili KTP (Basis DPRt)</th>
            <th className="p-3">Kontak &amp; Sosmed</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {paginatedList.map((m, idx) => {
            const isKetua = isDefinitiveLeader(m.jabatan);
            const globalIndex = startIndex + idx + 1;
            const dewan = getDewanWilayahInfo(m);

            return (
              <tr
                key={m.nik}
                className={`transition-colors ${
                  isKetua
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100/70 dark:hover:bg-amber-900/40'
                    : 'hover:bg-blue-50/40 dark:hover:bg-blue-950/20'
                }`}
              >
                <td className="p-3 text-center shrink-0">
                  {isKetua ? (
                    <span
                      className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[11px] font-black bg-amber-500 text-slate-950 font-mono shadow-xs"
                      title={`Ketua Definitif ${m.tingkatKepengurusan || ''} (Peringkat #1 Database)`}
                    >
                      #1
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      #{globalIndex}
                    </span>
                  )}
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-10 rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 shadow-2xs">
                      {resolveImageUrl(m.fotoProfilUrl) ? (
                        <img
                          src={resolveImageUrl(m.fotoProfilUrl)}
                          alt={m.namaLengkap}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className={`w-full h-full flex items-center justify-center text-[10px] font-bold font-mono ${getAvatarColor(m.namaLengkap).bgClass} ${getAvatarColor(m.namaLengkap).textClass}`}
                        >
                          {getInitials(m.namaLengkap)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                        <span>{m.namaLengkap}</span>
                        {isKetua && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-400/50">
                            Ketua #{m.tingkatKepengurusan || ''}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        NIK: {m.nik}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="p-3">
                  {dewan.isDewan ? (
                    <div className="flex flex-wrap items-center gap-1 mb-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9.5px] font-bold border ${
                          dewan.category === 'PERTIMBANGAN'
                            ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                            : 'bg-purple-100 dark:bg-purple-950/80 text-purple-900 dark:text-purple-200 border-purple-300 dark:border-purple-700'
                        }`}
                      >
                        <span>{dewan.councilName}</span>
                        <span className="opacity-50">·</span>
                        <span className="font-extrabold">{dewan.shortLocationLabel}</span>
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1 mb-1">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {m.tingkatKepengurusan || 'DPW'}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        Dewan Pimpinan
                      </span>
                    </div>
                  )}
                  <div className="font-medium text-slate-800 dark:text-slate-200">{m.jabatan}</div>
                </td>
                <td className="p-3 font-mono text-[11px]">
                  {m.nomorSK ? (
                    <div>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {m.nomorSK}
                      </span>
                      {m.tanggalSK && <div className="text-[10px] text-slate-400">{m.tanggalSK}</div>}
                    </div>
                  ) : (
                    <span className="text-amber-500 italic">Menunggu Terbit SK</span>
                  )}
                </td>
                <td className="p-3 font-mono">
                  {m.kodeReferral ? (
                    <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-300 font-bold text-[11px]">
                      {m.kodeReferral}
                    </span>
                  ) : (
                    <span className="text-slate-400">-</span>
                  )}
                </td>
                <td className="p-3">
                  <div className="text-slate-800 dark:text-slate-200 font-medium">{m.dprt}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Kec. {m.dpc}, {m.dpd}
                  </div>
                </td>
                <td className="p-3 text-[11px]">
                  <div className="font-mono text-slate-700 dark:text-slate-300">{m.nomorHP || '-'}</div>
                  {m.email && <div className="text-slate-500">{m.email}</div>}
                  {m.sosmed && <div className="text-blue-600 dark:text-blue-400">{m.sosmed}</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

interface DrilldownPaginationBarProps {
  startIndex: number;
  endIndex: number;
  totalCount: number;
  pageSize: number;
  setPageSize: (n: number) => void;
  safePage: number;
  totalPages: number;
  pageNumbers: Array<number | 'ellipsis'>;
  goToPage: (p: number) => void;
}

export const DrilldownPaginationBar: React.FC<DrilldownPaginationBarProps> = ({
  startIndex,
  endIndex,
  totalCount,
  pageSize,
  setPageSize,
  safePage,
  totalPages,
  pageNumbers,
  goToPage,
}) => (
  <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
    <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400">
      <span className="font-mono text-[11px]" data-tabular="true">
        Menampilkan{' '}
        <strong className="text-slate-800 dark:text-slate-200">
          {startIndex + 1}–{endIndex}
        </strong>{' '}
        dari{' '}
        <strong className="text-slate-800 dark:text-slate-200">
          {totalCount.toLocaleString('id-ID')}
        </strong>{' '}
        pengurus
      </span>
      <select
        value={pageSize}
        onChange={(e) => setPageSize(Number(e.target.value))}
        aria-label="Jumlah baris per halaman"
        className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#1A3282] cursor-pointer"
      >
        <option value={25}>25 / hal</option>
        <option value={50}>50 / hal</option>
        <option value={100}>100 / hal</option>
      </select>
    </div>

    {totalPages > 1 && (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => goToPage(safePage - 1)}
          disabled={safePage <= 1}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          title="Halaman Sebelumnya"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {pageNumbers.map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`ellipsis-${idx}`} className="px-1.5 text-[11px] text-slate-400 font-mono select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => goToPage(item)}
              className={`min-w-[28px] h-7 px-2 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                safePage === item
                  ? 'bg-[#1A3282] text-white shadow-2xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => goToPage(safePage + 1)}
          disabled={safePage >= totalPages}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          title="Halaman Berikutnya"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    )}
  </div>
);
