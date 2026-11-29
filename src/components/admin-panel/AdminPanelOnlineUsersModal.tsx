import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { AdminPanelOnlineTerritoryGroup } from '../../services/adminPanelService';

const fmtNum = (val: number | undefined | null): string =>
  Number(val ?? 0).toLocaleString('id-ID');

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  KETUA_DPW: 'Ketua DPW',
  KETUA_DPD: 'Ketua DPD',
  KETUA_DPC: 'Ketua DPC',
  KETUA_DPRT: 'Ketua DPRt',
  ADMIN_DPW: 'Admin DPW',
  ADMIN_DPD: 'Admin DPD',
  ADMIN_DPC: 'Admin DPC',
  ADMIN_DPRT: 'Admin DPRt',
  PENGURUS_DPW: 'Pengurus DPW',
  PENGURUS_DPD: 'Pengurus DPD',
  PENGURUS_DPC: 'Pengurus DPC',
  PENGURUS_DPRT: 'Pengurus DPRt',
  ANGGOTA: 'Anggota',
};

const formatRoleLabel = (role: string): string => {
  const key = (role || '').trim().toUpperCase();
  return ROLE_LABELS[key] || (key ? key.replace(/_/g, ' ') : 'Pengguna');
};

const formatSecondsAgo = (secondsAgo: number): string => {
  if (secondsAgo < 30) return 'Baru saja';
  if (secondsAgo < 60) return `${secondsAgo} dtk lalu`;
  return `${Math.max(1, Math.floor(secondsAgo / 60))} mnt lalu`;
};

interface AdminPanelOnlineUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onlineNow: number;
  onlineWindowMinutes: number;
  onlineByTerritory: AdminPanelOnlineTerritoryGroup[];
}

export const AdminPanelOnlineUsersModal: React.FC<AdminPanelOnlineUsersModalProps> = ({
  isOpen,
  onClose,
  onlineNow,
  onlineWindowMinutes,
  onlineByTerritory,
}) => {
  const [selectedTerritory, setSelectedTerritory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (!isOpen) {
      setSelectedTerritory('ALL');
      setSearchQuery('');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (selectedTerritory === 'ALL') return;
    const stillExists = onlineByTerritory.some((g) => g.territory === selectedTerritory);
    if (!stillExists) setSelectedTerritory('ALL');
  }, [onlineByTerritory, selectedTerritory]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return onlineByTerritory
      .filter((group) => selectedTerritory === 'ALL' || group.territory === selectedTerritory)
      .map((group) => {
        if (!q) return group;
        const territoryMatch = group.territory.toLowerCase().includes(q);
        const matchingUsers = territoryMatch
          ? group.users
          : group.users.filter(
              (u) =>
                u.fullName.toLowerCase().includes(q) ||
                u.username.toLowerCase().includes(q) ||
                u.jabatan.toLowerCase().includes(q) ||
                u.subTerritory.toLowerCase().includes(q) ||
                formatRoleLabel(u.role).toLowerCase().includes(q),
            );
        return {
          ...group,
          users: matchingUsers,
        };
      })
      .filter((group) => group.users.length > 0);
  }, [onlineByTerritory, selectedTerritory, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="online-users-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
      >
        {/* Sticky Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3
                id="online-users-modal-title"
                className="text-base font-heading font-bold text-slate-900 dark:text-white tracking-tight"
              >
                Pengguna Sedang Online
              </h3>
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider font-mono bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                data-tabular="true"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {fmtNum(onlineNow)} online · ≤ {onlineWindowMinutes} mnt
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Dikelompokkan berdasarkan wilayah DPW &amp; DPD · otomatis ter-refresh
            </p>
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

        {/* Filter Bar */}
        {onlineByTerritory.length > 0 && (
          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5 bg-slate-50/60 dark:bg-slate-900/60 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, username, jabatan, atau wilayah..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1A3282] dark:focus:border-blue-500"
            />
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              <button
                type="button"
                onClick={() => setSelectedTerritory('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  selectedTerritory === 'ALL'
                    ? 'bg-[#1A3282] text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                Semua Wilayah ({fmtNum(onlineNow)})
              </button>
              {onlineByTerritory.map((group) => (
                <button
                  key={group.territory}
                  type="button"
                  onClick={() => setSelectedTerritory(group.territory)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    selectedTerritory === group.territory
                      ? 'bg-[#1A3282] text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  {group.territory} ({fmtNum(group.count)})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-5 space-y-4 flex-1">
          {onlineByTerritory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-1">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Belum ada pengguna aktif dalam {onlineWindowMinutes} menit terakhir
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daftar akan terisi otomatis saat ada pengguna yang membuka atau beraktivitas di sistem.
              </p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center space-y-1">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Tidak ada pengguna yang cocok dengan filter
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ubah kata kunci pencarian atau pilih Semua Wilayah untuk melihat seluruh pengguna online.
              </p>
            </div>
          ) : (
            filteredGroups.map((group) => (
              <div
                key={group.territory}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-heading font-bold text-slate-800 dark:text-slate-100 truncate">
                      {group.territory}
                    </span>
                    {group.isProvince && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[#1A3282]/10 text-[#1A3282] dark:bg-blue-500/20 dark:text-blue-300 shrink-0">
                        PROVINSI
                      </span>
                    )}
                  </div>
                  <span
                    className="text-[11px] font-bold font-mono text-emerald-700 dark:text-emerald-400 shrink-0"
                    data-tabular="true"
                  >
                    {fmtNum(group.users.length)} online
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {group.users.map((user) => {
                    const roleLabel = formatRoleLabel(user.role);
                    const showJabatan =
                      Boolean(user.jabatan) && user.jabatan.toLowerCase() !== roleLabel.toLowerCase();
                    return (
                      <div key={user.id} className="px-4 py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {user.fullName}
                            </span>
                            {user.username && (
                              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                                @{user.username}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap pl-4 text-[11px]">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {roleLabel}
                            </span>
                            {showJabatan && (
                              <span className="text-slate-500 dark:text-slate-400">{user.jabatan}</span>
                            )}
                            {user.subTerritory && (
                              <span className="text-slate-500 dark:text-slate-400 font-medium">
                                · {user.subTerritory}
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 pt-0.5"
                          data-tabular="true"
                        >
                          {formatSecondsAgo(user.secondsAgo)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-900 shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Status online berdasarkan aktivitas {onlineWindowMinutes} menit terakhir.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#1A3282] hover:bg-[#21409A] text-white transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
