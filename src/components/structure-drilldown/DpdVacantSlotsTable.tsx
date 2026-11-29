import React from 'react';
import { DpdPimpinanCompliance } from '../../utils/structureReadinessUtils';
import { getInitials, getAvatarColor, resolveImageUrl } from '../../utils/imageUtils';

interface DpdVacantSlotsTableProps {
  selectedDpd: string;
  dpdCompliance: DpdPimpinanCompliance;
  onCloseModal: () => void;
  onOpenTerritorialMatrix?: (dpd?: string, dpc?: string, level?: 'DPW' | 'DPD' | 'DPC' | 'DPRt') => void;
}

export const DpdVacantSlotsTable: React.FC<DpdVacantSlotsTableProps> = ({
  selectedDpd,
  dpdCompliance,
  onCloseModal,
  onOpenTerritorialMatrix,
}) => {
  return (
    <div className="space-y-3">
      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-950 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="font-bold">
            Daftar {dpdCompliance.vacantCount} Jabatan DPD Bagian A yang Belum Terisi
          </span>
          <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
            Wilayah: <strong>{selectedDpd}</strong> &middot; Perlu dilengkapi pengurus ber-SK resmi.
          </p>
        </div>
        {onOpenTerritorialMatrix && (
          <button
            onClick={() => {
              onCloseModal();
              onOpenTerritorialMatrix(selectedDpd, undefined, 'DPD');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs shrink-0"
          >
            <span>+ Isi di Matriks DPD</span>
          </button>
        )}
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
              <th className="p-3 w-12 text-center">No</th>
              <th className="p-3">Nama Jabatan Baku (36 Formasi Resmi DPD)</th>
              <th className="p-3 text-center w-32">Status Keterisian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {dpdCompliance.slots.map((slot) => (
              <tr
                key={slot.no}
                className={
                  slot.isFilled
                    ? 'bg-slate-50/40 dark:bg-slate-900/40'
                    : 'bg-amber-50/30 dark:bg-amber-950/20'
                }
              >
                <td className="p-3 text-center font-mono font-bold text-slate-500">
                  #{slot.no}
                </td>
                <td className="p-3">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {slot.jabatan}
                  </div>
                  {slot.isFilled && slot.member ? (
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-5 h-6 rounded overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 shadow-2xs">
                        {resolveImageUrl(slot.member.fotoProfilUrl) ? (
                          <img
                            src={resolveImageUrl(slot.member.fotoProfilUrl)}
                            alt={slot.member.namaLengkap}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div
                            className={`w-full h-full flex items-center justify-center text-[8px] font-bold font-mono ${getAvatarColor(slot.member.namaLengkap).bgClass} ${getAvatarColor(slot.member.namaLengkap).textClass}`}
                          >
                            {getInitials(slot.member.namaLengkap)}
                          </div>
                        )}
                      </div>
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                        ✓ Terisi: <strong className="font-semibold text-slate-800 dark:text-slate-200">{slot.member.namaLengkap}</strong> (NIK: {slot.member.nik})
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-rose-500 dark:text-rose-400 font-medium">
                      ⚡ Belum terisi / lowong di data SK
                    </div>
                  )}
                </td>
                <td className="p-3 text-center">
                  {slot.isFilled ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                      <span>Terisi</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
                      <span>Lowong</span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
