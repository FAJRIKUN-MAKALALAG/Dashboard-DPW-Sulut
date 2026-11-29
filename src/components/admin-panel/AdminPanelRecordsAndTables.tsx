import React from 'react';
import { AdminPanelTelemetry } from '../../services/adminPanelService';
import { fmtNum } from './AdminPanelHeroAndSessions';

const AUDIT_ACTION_LABELS: Record<string, string> = {
  CREATE: 'Tambah Kader',
  UPDATE: 'Ubah Data',
  STATUS_CHANGE: 'Mutasi Status',
  BULK_IMPORT: 'Impor Massal',
  DELETE: 'Hapus Kader',
  DELETE_REQUEST: 'Ajukan Hapus',
  DELETE_REJECT: 'Tolak Hapus',
};

interface AdminPanelRecordsAndTablesProps {
  data: AdminPanelTelemetry | null;
}

export const AdminPanelRecordsAndTables: React.FC<AdminPanelRecordsAndTablesProps> = ({ data }) => {
  const records = data?.records;

  return (
    <>
      {/* 5. Seluruh Pencatatan Sistem & Inventaris Kantor (Non-Keuangan) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Jejak Audit
            </h2>
            <span className="text-[10px] font-mono text-slate-400">audit_logs</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Total', val: records?.auditLogs.total },
              { label: 'Hari Ini', val: records?.auditLogs.today },
              { label: '7 Hari', val: records?.auditLogs.last7Days },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-2.5 py-2">
                <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className="text-base font-bold font-mono text-slate-900 dark:text-white" data-tabular="true">
                  {fmtNum(item.val)}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
            {Object.entries(records?.auditLogs.byAction ?? {}).map(([action, count]) => (
              <div key={action} className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">
                  {AUDIT_ACTION_LABELS[action] || action}
                </span>
                <span className="font-bold font-mono text-slate-800 dark:text-slate-200" data-tabular="true">
                  {fmtNum(count)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Pengajuan Hapus
            </h2>
            <span className="text-[10px] font-mono text-slate-400">deletion_requests</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'Total Pengajuan', val: records?.deletionRequests.total },
              { label: 'Menunggu (Pending)', val: records?.deletionRequests.pending, highlight: 'text-amber-600 dark:text-amber-400' },
              { label: 'Disetujui', val: records?.deletionRequests.approved },
              { label: 'Ditolak', val: records?.deletionRequests.rejected },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5"
              >
                <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{item.label}</div>
                <div
                  className={`text-base sm:text-lg font-bold font-mono mt-0.5 ${item.highlight || 'text-slate-900 dark:text-white'}`}
                  data-tabular="true"
                >
                  {fmtNum(item.val)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Live Support Chat
            </h2>
            <span className="text-[10px] font-mono text-slate-400">support_messages</span>
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Total Pesan Tercatat', val: records?.supportChat.totalMessages },
              { label: 'Total Room / Thread', val: records?.supportChat.totalThreads },
              { label: 'Pesan Belum Dibaca', val: records?.supportChat.unreadMessages, highlight: 'text-rose-600 dark:text-rose-400' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5"
              >
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{item.label}</span>
                <span
                  className={`text-base sm:text-lg font-bold font-mono ${item.highlight || 'text-slate-900 dark:text-white'}`}
                  data-tabular="true"
                >
                  {fmtNum(item.val)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-heading font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Inventaris Kantor
            </h2>
            <span className="text-[10px] font-mono text-slate-400">inventory_items</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Jenis Item</div>
              <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white" data-tabular="true">
                {fmtNum(records?.inventory.totalItems)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Total Unit</div>
              <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white" data-tabular="true">
                {fmtNum(records?.inventory.totalUnits)}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center pt-1">
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 py-1.5">
              <div className="text-[10px] text-slate-400">Baik</div>
              <div className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400" data-tabular="true">
                {fmtNum(records?.inventory.baik)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 py-1.5">
              <div className="text-[10px] text-slate-400">Perbaikan</div>
              <div className="text-xs font-bold font-mono text-amber-600 dark:text-amber-400" data-tabular="true">
                {fmtNum(records?.inventory.perbaikan)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 py-1.5">
              <div className="text-[10px] text-slate-400">Rusak</div>
              <div className="text-xs font-bold font-mono text-rose-600 dark:text-rose-400" data-tabular="true">
                {fmtNum(records?.inventory.rusak)}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-1 pt-1 border-t border-slate-100 dark:border-slate-800 text-center">
            {(['1', '2', '3', '4', '5'] as const).map((fl) => (
              <div key={fl}>
                <div className="text-[9px] text-slate-400">Lt.{fl}</div>
                <div className="text-xs font-bold font-mono text-slate-700 dark:text-slate-200" data-tabular="true">
                  {fmtNum(records?.inventory.byFloor[fl])}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
};
