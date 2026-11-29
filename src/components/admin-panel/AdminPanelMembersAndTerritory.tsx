import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { AdminPanelTelemetry } from '../../services/adminPanelService';
import { fmtNum } from './AdminPanelHeroAndSessions';

interface AdminPanelMembersAndTerritoryProps {
  data: AdminPanelTelemetry | null;
  isDpdExpanded: boolean;
  onToggleDpdExpanded: () => void;
}

export const AdminPanelMembersAndTerritory: React.FC<AdminPanelMembersAndTerritoryProps> = ({
  data,
  isDpdExpanded,
  onToggleDpdExpanded,
}) => {
  const members = data?.members;
  const territories = data?.territories;

  return (
    <>
      {/* 3. Komposisi & Status Kader */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <h2 className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Komposisi &amp; Status Kader
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Pengurus SK', val: members?.pengurus },
            { label: 'Anggota Biasa', val: members?.anggotaBiasa },
            { label: 'Status Aktif', val: members?.aktif },
            { label: 'Status Non-Aktif', val: members?.nonAktif },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {item.label}
              </div>
              <div
                className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white mt-0.5 tracking-tight"
                data-tabular="true"
              >
                {fmtNum(item.val)}
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
          <div>
            <div className="text-[10px] text-slate-400">Meninggal</div>
            <div className="text-sm font-bold font-mono text-slate-700 dark:text-slate-200" data-tabular="true">
              {fmtNum(members?.meninggal)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Mundur / Pindah</div>
            <div className="text-sm font-bold font-mono text-slate-700 dark:text-slate-200" data-tabular="true">
              {fmtNum(members?.mundurPindahPartai)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Pindah Domisili</div>
            <div className="text-sm font-bold font-mono text-slate-700 dark:text-slate-200" data-tabular="true">
              {fmtNum(members?.pindahDomisili)}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Ringkasan Angka per 15 Kab/Kota (DPD) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Angka Keseluruhan per Wilayah DPD (Kab/Kota)
            </h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Total kader · Pengurus · Anggota Biasa · Aktif
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleDpdExpanded}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <span>{isDpdExpanded ? 'Sembunyikan' : 'Tampilkan'}</span>
            {isDpdExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {isDpdExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5 pt-1">
            {(territories?.perDpd ?? []).map((row) => (
              <div
                key={row.dpd}
                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate" title={row.dpd}>
                    {row.dpd}
                  </span>
                  <span
                    className="text-sm font-bold font-mono text-[#1A3282] dark:text-blue-400 shrink-0"
                    data-tabular="true"
                  >
                    {fmtNum(row.total)}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-200/60 dark:border-slate-700/60 pt-1.5">
                  <div>
                    <span className="block text-[9px] text-slate-400">Pengurus</span>
                    <strong className="font-mono font-bold text-slate-700 dark:text-slate-200" data-tabular="true">
                      {fmtNum(row.pengurus)}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-400">Anggota</span>
                    <strong className="font-mono font-bold text-slate-700 dark:text-slate-200" data-tabular="true">
                      {fmtNum(row.anggotaBiasa)}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-400">Aktif</span>
                    <strong className="font-mono font-bold text-emerald-600 dark:text-emerald-400" data-tabular="true">
                      {fmtNum(row.aktif)}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
};
