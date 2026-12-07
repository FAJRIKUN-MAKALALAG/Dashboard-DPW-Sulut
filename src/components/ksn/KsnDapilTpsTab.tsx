import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  Home,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { SULUT_REGIONS } from '../../data/sulutRegions';
import {
  ElectionLevel,
  KsnDapilArea,
  KsnDapilOverviewItem,
  KsnDapilRegionTreeResponse,
  KsnDapilTpsItem,
  KsnService,
} from '../../services/ksnService';
import { UserSession } from '../../types';
import { KsnDapilBallotSheetView } from './KsnDapilBallotSheetView';
import { KsnTpsResultModal } from './KsnTpsResultModal';

interface KsnDapilTpsTabProps {
  eventId: string;
  eventYear?: number;
  session: UserSession;
  canManageMaster?: boolean;
  refreshVersion?: number;
  showToast?: (msg: string) => void;
}

const normalizeName = (val: string): string =>
  val
    .toLowerCase()
    .replace(/^(kabupaten|kab\.|kab|kota|kecamatan|kec\.|kec)\s+/i, '')
    .replace(/\bkep\.\b/gi, 'kepulauan')
    .replace(/[^a-z0-9]/g, '')
    .trim();

const LEVEL_TABS: { id: ElectionLevel; label: string }[] = [
  { id: 'DPR_RI', label: 'Dapil DPR RI' },
  { id: 'DPRD_PROV', label: 'Dapil DPRD Provinsi' },
  { id: 'DPRD_KABKOTA', label: 'Dapil DPRD Kab / Kota' },
];

function computeAllowedRegions(
  level: ElectionLevel,
  dpdInduk: string,
  areas: KsnDapilArea[],
  lockedDpd: string,
  lockedDpc: string
) {
  const isAllSulut =
    level === 'DPR_RI' && (dpdInduk === 'ALL' || areas.some((a) => a.dpd === 'ALL'));

  const candidates = isAllSulut
    ? SULUT_REGIONS.map((r) => ({ dpd: r.name, subdistricts: r.subdistricts }))
    : SULUT_REGIONS.filter((r) =>
        areas.some((a) => normalizeName(a.dpd) === normalizeName(r.name))
      ).map((r) => {
        const allKecInDpd = areas.some(
          (a) => normalizeName(a.dpd) === normalizeName(r.name) && a.dpc === 'ALL'
        );
        const filteredSubs = allKecInDpd
          ? r.subdistricts
          : r.subdistricts.filter((s) =>
              areas.some(
                (a) =>
                  normalizeName(a.dpd) === normalizeName(r.name) &&
                  normalizeName(a.dpc) === normalizeName(s.name)
              )
            );
        return { dpd: r.name, subdistricts: filteredSubs };
      });

  if (!lockedDpd) return candidates;
  return candidates
    .filter((c) => normalizeName(c.dpd) === normalizeName(lockedDpd))
    .map((c) => ({
      ...c,
      subdistricts: lockedDpc
        ? c.subdistricts.filter((s) => normalizeName(s.name) === normalizeName(lockedDpc))
        : c.subdistricts,
    }));
}

export const KsnDapilTpsTab: React.FC<KsnDapilTpsTabProps> = ({
  eventId,
  eventYear = 2024,
  session,
  canManageMaster = false,
  refreshVersion = 0,
  showToast,
}) => {
  const lockedDpd = session.dpdAccess && session.dpdAccess !== 'ALL' ? session.dpdAccess : '';
  const lockedDpc = session.dpcAccess && session.dpcAccess !== 'ALL' ? session.dpcAccess : '';
  const lockedDprt = session.dprtAccess && session.dprtAccess !== 'ALL' ? session.dprtAccess : '';

  const [level, setLevel] = useState<ElectionLevel>('DPR_RI');
  const [filterDpd, setFilterDpd] = useState<string>(lockedDpd || 'ALL');
  const [dapilsList, setDapilsList] = useState<KsnDapilOverviewItem[]>([]);
  const [loadingDapils, setLoadingDapils] = useState<boolean>(false);
  const [syncing2024Tps, setSyncing2024Tps] = useState<boolean>(false);
  const autoSyncedTpsRef = useRef<boolean>(false);

  // Drill-down inside Dapil wrapper cards
  const [selectedKabGroup, setSelectedKabGroup] = useState<string>('');
  const [selectedDapilId, setSelectedDapilId] = useState<string | null>(null);
  const [dapilInnerTab, setDapilInnerTab] = useState<'tps' | 'ballot'>('tps');
  const [selectedDpd, setSelectedDpd] = useState<string | null>(null);
  const [selectedDpc, setSelectedDpc] = useState<string | null>(null);
  const [selectedDprt, setSelectedDprt] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [regionTreeMap, setRegionTreeMap] = useState<Record<string, KsnDapilRegionTreeResponse>>({});
  const [loadingTree, setLoadingTree] = useState<boolean>(false);
  const [villageTpsMap, setVillageTpsMap] = useState<Record<string, KsnDapilTpsItem[]>>({});
  const [loadingVillageTps, setLoadingVillageTps] = useState<boolean>(false);

  // Inline "+ Tambah Lokasi TPS" form inside active Dapil wrapper
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [formDpd, setFormDpd] = useState<string>('');
  const [formDpc, setFormDpc] = useState<string>('');
  const [formDprt, setFormDprt] = useState<string>('');
  const [genStart, setGenStart] = useState<number>(1);
  const [genEnd, setGenEnd] = useState<number>(3);
  const [genDpt, setGenDpt] = useState<number>(300);
  const [genJenis, setGenJenis] = useState<string>('REGULER');
  const [isAddingTps, setIsAddingTps] = useState<boolean>(false);

  // Active TPS Result Modal
  const [activeTpsModal, setActiveTpsModal] = useState<{
    tpsId: string;
    dapilId: string;
    dpd: string;
    dpc: string;
    dprt: string;
  } | null>(null);

  const fetchDapilTree = useCallback(
    async (dapilId: string, silent = false) => {
      if (!silent) setLoadingTree(true);
      try {
        const res = await KsnService.getDapilRegionTree(dapilId);
        setRegionTreeMap((prev) => ({ ...prev, [dapilId]: res }));
      } catch (err: any) {
        if (!silent) showToast?.(err?.message || 'Gagal memuat wilayah & TPS pada Dapil ini.');
      } finally {
        if (!silent) setLoadingTree(false);
      }
    },
    [showToast]
  );

  const fetchVillageTps = useCallback(
    async (dapilId: string, dpd: string, dpc: string, dprt: string, silent = false) => {
      const vilKey = `${dapilId}|${dpd}|${dpc}|${dprt}`;
      if (!silent) setLoadingVillageTps(true);
      try {
        const res = await KsnService.getDapilVillageTps(dapilId, dpd, dpc, dprt);
        setVillageTpsMap((prev) => ({ ...prev, [vilKey]: res.tpsList || [] }));
      } catch (err: any) {
        if (!silent) showToast?.(err?.message || `Gagal memuat daftar TPS untuk ${dprt}.`);
      } finally {
        if (!silent) setLoadingVillageTps(false);
      }
    },
    [showToast]
  );

  const loadDapils = useCallback(async (silent = false) => {
    if (!eventId) {
      setDapilsList([]);
      return;
    }
    if (!silent) setLoadingDapils(true);
    try {
      const dpdParam =
        level === 'DPR_RI'
          ? undefined
          : lockedDpd || (filterDpd !== 'ALL' ? filterDpd : undefined);
      let items = await KsnService.getDapilsOverview(eventId, level, dpdParam);

      const sumTps = items.reduce((acc, item) => acc + item.totalTps, 0);
      if (
        !silent &&
        sumTps === 0 &&
        items.length > 0 &&
        canManageMaster &&
        !autoSyncedTpsRef.current &&
        filterDpd === 'ALL'
      ) {
        autoSyncedTpsRef.current = true;
        setSyncing2024Tps(true);
        try {
          await KsnService.seedPemilu2024();
          items = await KsnService.getDapilsOverview(eventId, level, dpdParam);
        } finally {
          setSyncing2024Tps(false);
        }
      }

      setDapilsList(items);

      if (!silent && items.length === 1) {
        const onlyId = items[0].id;
        setSelectedDapilId(onlyId);
        fetchDapilTree(onlyId);
      }
    } catch (err: any) {
      if (!silent) showToast?.(err?.message || 'Gagal memuat daftar Dapil.');
    } finally {
      if (!silent) setLoadingDapils(false);
    }
  }, [eventId, level, filterDpd, lockedDpd, canManageMaster, showToast, fetchDapilTree]);

  useEffect(() => {
    setSelectedKabGroup('');
    setSelectedDapilId(null);
    setDapilInnerTab('tps');
    setSelectedDpd(null);
    setSelectedDpc(null);
    setSelectedDprt(null);
    setSearchTerm('');
    setShowAddForm(false);
    loadDapils(false);
  }, [loadDapils]);

  const effectiveKabGroup = useMemo(() => {
    if (level !== 'DPRD_KABKOTA') return '';
    return lockedDpd || (filterDpd !== 'ALL' ? filterDpd : selectedKabGroup);
  }, [level, lockedDpd, filterDpd, selectedKabGroup]);

  const kabKotaGroups = useMemo(() => {
    if (level !== 'DPRD_KABKOTA') return [];
    const grouped = new Map<string, KsnDapilOverviewItem[]>();
    dapilsList.forEach((d) => {
      const key = d.dpdInduk || 'Lainnya';
      const arr = grouped.get(key) || [];
      arr.push(d);
      grouped.set(key, arr);
    });
    const orderedKeys = SULUT_REGIONS.map((r) => r.name);
    return Array.from(grouped.entries())
      .sort(([a], [b]) => {
        const ia = orderedKeys.findIndex((x) => normalizeName(x) === normalizeName(a));
        const ib = orderedKeys.findIndex((x) => normalizeName(x) === normalizeName(b));
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      })
      .map(([name, items]) => {
        const totalKursi = items.reduce((s, d) => s + (d.kuotaKursi || 0), 0);
        const totalTps = items.reduce((s, d) => s + (d.totalTps || 0), 0);
        const submittedTps = items.reduce((s, d) => s + (d.submittedTps || 0), 0);
        const suaraSah = items.reduce((s, d) => s + (d.suaraSah || 0), 0);
        const nasdemVotes = items.reduce((s, d) => s + (d.nasdemVotes || 0), 0);
        const photoCount = items.reduce((s, d) => s + (d.photoCount || 0), 0);
        return {
          name,
          dapils: items,
          totalKursi,
          totalTps,
          submittedTps,
          suaraSah,
          nasdemVotes,
          photoCount,
        };
      });
  }, [level, dapilsList]);

  const visibleDapils = useMemo(() => {
    if (level === 'DPRD_KABKOTA' && effectiveKabGroup) {
      return dapilsList.filter(
        (d) => normalizeName(d.dpdInduk) === normalizeName(effectiveKabGroup)
      );
    }
    return dapilsList;
  }, [level, effectiveKabGroup, dapilsList]);

  const handleOpenDapilCard = (dapilId: string, initialTab: 'tps' | 'ballot' = 'tps') => {
    setSelectedDapilId(dapilId);
    setDapilInnerTab(initialTab);
    setSelectedDpd(null);
    setSelectedDpc(null);
    setSelectedDprt(null);
    setSearchTerm('');
    setShowAddForm(false);
    if (!regionTreeMap[dapilId]) {
      fetchDapilTree(dapilId);
    }
  };

  const handleManualSync2024Tps = async () => {
    setSyncing2024Tps(true);
    try {
      const res = await KsnService.seedPemilu2024();
      showToast?.(
        `Berhasil menyinkronkan ${res.tpsAdded ?? res.totalTps ?? 8240} TPS Pemilu 2024 se-Sulut.`
      );
      setRegionTreeMap({});
      setVillageTpsMap({});
      await loadDapils();
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menyinkronkan data TPS 2024.');
    } finally {
      setSyncing2024Tps(false);
    }
  };

  const activeDapilOverview = useMemo(
    () => dapilsList.find((d) => d.id === selectedDapilId) || null,
    [dapilsList, selectedDapilId]
  );
  const activeTree = selectedDapilId ? regionTreeMap[selectedDapilId] || null : null;

  // Auto-resolve single-DPD Dapils (all 60 DPRD Kab/Kota & Sulawesi Utara 1) straight to Kecamatan grid
  const effectiveDpdName = useMemo(() => {
    if (!activeTree) return selectedDpd;
    if (activeTree.dpdList.length === 1) return activeTree.dpdList[0].dpd;
    return selectedDpd;
  }, [activeTree, selectedDpd]);

  const activeDpdItem = useMemo(() => {
    if (!activeTree || !effectiveDpdName) return null;
    return activeTree.dpdList.find((x) => x.dpd === effectiveDpdName) || null;
  }, [activeTree, effectiveDpdName]);

  const activeDpcItem = useMemo(() => {
    if (!activeDpdItem || !selectedDpc) return null;
    return activeDpdItem.subdistricts.find((s) => s.dpc === selectedDpc) || null;
  }, [activeDpdItem, selectedDpc]);

  const activeVilItem = useMemo(() => {
    if (!activeDpcItem || !selectedDprt) return null;
    return activeDpcItem.villages.find((v) => v.dprt === selectedDprt) || null;
  }, [activeDpcItem, selectedDprt]);

  // Flat searchable village cards across the active Dapil
  const searchVillageResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || !activeTree) return [];
    const results: {
      dpd: string;
      dpc: string;
      dprt: string;
      totalTps: number;
      submittedTps: number;
      suaraSah: number;
      nasdemVotes: number;
      photoCount: number;
    }[] = [];
    activeTree.dpdList.forEach((dpdItem) => {
      dpdItem.subdistricts.forEach((sub) => {
        sub.villages.forEach((vil) => {
          if (
            vil.dprt.toLowerCase().includes(q) ||
            sub.dpc.toLowerCase().includes(q) ||
            dpdItem.dpd.toLowerCase().includes(q)
          ) {
            results.push({
              dpd: dpdItem.dpd,
              dpc: sub.dpc,
              ...vil,
            });
          }
        });
      });
    });
    return results;
  }, [searchTerm, activeTree]);

  // Region options for "+ Tambah TPS" inside the active Dapil
  const allowedRegions = useMemo(() => {
    if (!activeDapilOverview) return [];
    return computeAllowedRegions(
      activeDapilOverview.level,
      activeDapilOverview.dpdInduk,
      activeDapilOverview.areas || [],
      lockedDpd,
      lockedDpc
    );
  }, [activeDapilOverview, lockedDpd, lockedDpc]);

  const availableSubdistricts = useMemo(() => {
    return allowedRegions.find((r) => r.dpd === formDpd)?.subdistricts || [];
  }, [allowedRegions, formDpd]);

  const availableVillages = useMemo(() => {
    const subs = availableSubdistricts.find((s) => s.name === formDpc)?.villages || [];
    if (!lockedDprt) return subs;
    return subs.filter((v) => normalizeName(v) === normalizeName(lockedDprt));
  }, [availableSubdistricts, formDpc, lockedDprt]);

  useEffect(() => {
    if (effectiveDpdName && allowedRegions.some((r) => r.dpd === effectiveDpdName)) {
      setFormDpd(effectiveDpdName);
    } else if (allowedRegions.length > 0 && !allowedRegions.some((r) => r.dpd === formDpd)) {
      setFormDpd(allowedRegions[0].dpd);
    }
  }, [allowedRegions, effectiveDpdName, formDpd]);

  useEffect(() => {
    if (selectedDpc && availableSubdistricts.some((s) => s.name === selectedDpc)) {
      setFormDpc(selectedDpc);
    } else if (
      availableSubdistricts.length > 0 &&
      !availableSubdistricts.some((s) => s.name === formDpc)
    ) {
      setFormDpc(availableSubdistricts[0].name);
    }
  }, [availableSubdistricts, selectedDpc, formDpc]);

  useEffect(() => {
    if (selectedDprt && availableVillages.includes(selectedDprt)) {
      setFormDprt(selectedDprt);
    } else if (availableVillages.length > 0 && !availableVillages.includes(formDprt)) {
      setFormDprt(availableVillages[0]);
    }
  }, [availableVillages, selectedDprt, formDprt]);

  const handleOpenVillageGrid = (dpd: string, dpc: string, dprt: string) => {
    if (!selectedDapilId) return;
    setSearchTerm('');
    setSelectedDpd(dpd);
    setSelectedDpc(dpc);
    setSelectedDprt(dprt);
    const vilKey = `${selectedDapilId}|${dpd}|${dpc}|${dprt}`;
    if (!villageTpsMap[vilKey]) {
      fetchVillageTps(selectedDapilId, dpd, dpc, dprt);
    }
  };

  const handleGenerateTps = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId || !selectedDapilId || !formDpd || !formDpc || !formDprt) return;
    setIsAddingTps(true);
    try {
      const res = await KsnService.generateTpsBatch({
        eventId,
        dpd: formDpd,
        dpc: formDpc,
        dprt: formDprt,
        startNumber: genStart,
        endNumber: genEnd,
        defaultDpt: genDpt,
        jenisTps: genJenis,
      });
      showToast?.(`Berhasil menambahkan ${res.createdCount} TPS di ${formDprt}.`);
      setShowAddForm(false);
      await Promise.all([
        fetchDapilTree(selectedDapilId),
        fetchVillageTps(selectedDapilId, formDpd, formDpc, formDprt),
        loadDapils(),
      ]);
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menambah TPS.');
    } finally {
      setIsAddingTps(false);
    }
  };

  const handleDeleteTps = async (
    dapilId: string,
    dpd: string,
    dpc: string,
    dprt: string,
    tpsId: string,
    nomorTps: string
  ) => {
    if (!window.confirm(`Hapus TPS ${nomorTps} (${dprt})?`)) return;
    try {
      await KsnService.deleteTps(tpsId);
      showToast?.(`TPS ${nomorTps} dihapus.`);
      await Promise.all([
        fetchDapilTree(dapilId),
        fetchVillageTps(dapilId, dpd, dpc, dprt),
        loadDapils(),
      ]);
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menghapus TPS.');
    }
  };

  const totalOverviewTps = dapilsList.reduce((acc, d) => acc + d.totalTps, 0);
  const currentVillageKey =
    selectedDapilId && effectiveDpdName && selectedDpc && selectedDprt
      ? `${selectedDapilId}|${effectiveDpdName}|${selectedDpc}|${selectedDprt}`
      : null;
  const currentVillageTps = currentVillageKey ? villageTpsMap[currentVillageKey] || [] : [];

  useEffect(() => {
    if (refreshVersion <= 0) return;
    loadDapils(true);
    if (selectedDapilId) {
      fetchDapilTree(selectedDapilId, true);
      if (effectiveDpdName && selectedDpc && selectedDprt) {
        fetchVillageTps(selectedDapilId, effectiveDpdName, selectedDpc, selectedDprt, true);
      }
    }
  }, [
    refreshVersion,
    loadDapils,
    selectedDapilId,
    fetchDapilTree,
    effectiveDpdName,
    selectedDpc,
    selectedDprt,
    fetchVillageTps,
  ]);

  return (
    <div className="space-y-4">
      {/* Filter Tingkatan & Kab/Kota */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {LEVEL_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setLevel(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                level === t.id
                  ? 'bg-[#1A3282] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageMaster && totalOverviewTps === 0 && !loadingDapils && (
            <button
              type="button"
              disabled={syncing2024Tps}
              onClick={handleManualSync2024Tps}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing2024Tps ? 'animate-spin' : ''}`} />
              <span>{syncing2024Tps ? 'Memuat 8.240 TPS...' : 'Muat 8.240 TPS Pemilu 2024'}</span>
            </button>
          )}

          {level !== 'DPR_RI' && !lockedDpd && (
            <select
              value={filterDpd}
              onChange={(e) => setFilterDpd(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="ALL">Semua Kabupaten / Kota</option>
              {SULUT_REGIONS.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Loading / Empty states */}
      {syncing2024Tps ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center space-y-2">
          <RefreshCw className="w-6 h-6 animate-spin text-[#1A3282] mx-auto" />
          <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Menyiapkan alokasi 8.240 TPS Pemilu 2024 di 1.839 Desa/Kelurahan se-Sulawesi Utara...
          </div>
        </div>
      ) : loadingDapils ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center text-xs text-slate-500">
          Memuat grid Dapil &amp; lokasi TPS...
        </div>
      ) : dapilsList.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center text-xs text-slate-500">
          Belum ada Dapil pada filter ini.
        </div>
      ) : !selectedDapilId || !activeDapilOverview ? (
        level === 'DPRD_KABKOTA' && !effectiveKabGroup ? (
          /* ==================== GRID 15 KABUPATEN/KOTA (DPRD KAB/KOTA) ==================== */
          <div className="space-y-3 animate-tab-enter">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Pilih Kabupaten / Kota untuk Membuka Dapil &amp; Lokasi TPS DPRD Kab/Kota:
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {kabKotaGroups.length} Kab/Kota · {dapilsList.length} Dapil
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {kabKotaGroups.map((g) => {
                const pct =
                  g.totalTps > 0 ? Math.min(100, Math.round((g.submittedTps / g.totalTps) * 100)) : 0;

                return (
                  <div
                    key={g.name}
                    onClick={() => setSelectedKabGroup(g.name)}
                    className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-[#1A3282] dark:hover:border-[#FFDD00]/70 transition-all shadow-2xs hover:shadow-sm cursor-pointer flex flex-col justify-between gap-3.5 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00] flex items-center justify-center shrink-0 mt-0.5">
                            <Building2 className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-[#1A3282] dark:group-hover:text-[#FFDD00] transition-colors line-clamp-2 leading-snug">
                              {g.name}
                            </h3>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              {g.dapils.length} Dapil · {g.totalKursi} Kursi
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 shrink-0">
                          {g.totalTps.toLocaleString('id-ID')} TPS
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-3">
                        <div
                          className="h-full bg-[#1A3282] dark:bg-[#FFDD00]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 text-center">
                      <div>
                        <span className="text-[10px] text-slate-400 block">TPS Masuk</span>
                        <strong className="text-xs font-mono tabular-nums text-slate-900 dark:text-white">
                          {g.submittedTps}/{g.totalTps.toLocaleString('id-ID')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Suara Sah</span>
                        <strong className="text-xs font-mono tabular-nums text-slate-900 dark:text-white">
                          {g.suaraSah.toLocaleString('id-ID')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">NasDem</span>
                        <strong className="text-xs font-mono tabular-nums text-[#1A3282] dark:text-[#FFDD00]">
                          {g.nasdemVotes.toLocaleString('id-ID')}
                        </strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-500 font-mono">
                        {g.photoCount} Foto
                      </span>
                      <span className="font-bold text-[#1A3282] dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                        Buka {g.dapils.length} Dapil &raquo;
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* ==================== GRID KOTAK DAPIL (DIBUNGKUS PER KAB/KOTA UNTUK DPRD KAB/KOTA) ==================== */
          <div className="space-y-4 animate-tab-enter">
            {level === 'DPRD_KABKOTA' && effectiveKabGroup && (
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {!lockedDpd && filterDpd === 'ALL' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedKabGroup('')}
                        className="inline-flex items-center gap-1 font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <Home className="w-3.5 h-3.5" />
                        <span>15 Kabupaten / Kota</span>
                      </button>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </>
                  )}
                  <span className="text-sm font-black text-slate-900 dark:text-white">
                    {effectiveKabGroup}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00] text-[10px] font-mono font-bold">
                    {visibleDapils.length} Dapil
                  </span>
                </div>

                {!lockedDpd && filterDpd === 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedKabGroup('')}
                    className="text-xs font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer self-start sm:self-auto"
                  >
                    &laquo; Pilih Kabupaten / Kota Lain
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleDapils.map((d) => {
                const pct =
                  d.totalTps > 0 ? Math.min(100, Math.round((d.submittedTps / d.totalTps) * 100)) : 0;

                return (
                  <div
                    key={d.id}
                    onClick={() => handleOpenDapilCard(d.id)}
                    className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-[#1A3282] dark:hover:border-[#FFDD00]/70 transition-all shadow-2xs hover:shadow-sm cursor-pointer flex flex-col justify-between gap-3.5 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white group-hover:text-[#1A3282] dark:group-hover:text-[#FFDD00] transition-colors">
                          {d.namaDapil}
                        </h3>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00] border border-blue-200/60 dark:border-blue-800/60 shrink-0">
                          {d.kuotaKursi} Kursi
                        </span>
                      </div>

                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                        <MapPin className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
                        {d.areas
                          .map((a) =>
                            a.dpc !== 'ALL' ? a.dpc : a.dpd === 'ALL' ? 'Seluruh Sulut' : a.dpd
                          )
                          .join(', ')}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#1A3282] dark:bg-[#FFDD00] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 text-center">
                        <div>
                          <span className="text-[10px] text-slate-400 block">TPS Masuk</span>
                          <strong className="text-xs font-mono tabular-nums text-slate-900 dark:text-white">
                            {d.submittedTps}/{d.totalTps.toLocaleString('id-ID')}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Suara Sah</span>
                          <strong className="text-xs font-mono tabular-nums text-slate-900 dark:text-white">
                            {d.suaraSah.toLocaleString('id-ID')}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">NasDem</span>
                          <strong className="text-xs font-mono tabular-nums text-[#1A3282] dark:text-[#FFDD00]">
                            {d.nasdemVotes.toLocaleString('id-ID')}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDapilCard(d.id, 'ballot');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#1A3282] hover:text-white text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Kertas Suara</span>
                      </button>
                      <span className="font-bold text-[#1A3282] dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                        Lokasi TPS &raquo;
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        /* ==================== PEMBUNGKUS 1 DAPIL (GRID KOTAK KAB/KOTA -> KEC -> DESA -> TPS) ==================== */
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
          {/* Header Pembungkus Dapil + Breadcrumb */}
          <div className="p-4 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            {/* Breadcrumb Navigasi Cepat di Dalam Dapil */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {level === 'DPRD_KABKOTA' ? (
                <>
                  {!lockedDpd && filterDpd === 'ALL' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedKabGroup('');
                          setSelectedDapilId(null);
                          setSelectedDpd(null);
                          setSelectedDpc(null);
                          setSelectedDprt(null);
                          setSearchTerm('');
                        }}
                        className="inline-flex items-center gap-1 font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <Home className="w-3.5 h-3.5" />
                        <span>15 Kab/Kota</span>
                      </button>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedKabGroup(activeDapilOverview.dpdInduk);
                      setSelectedDapilId(null);
                      setSelectedDpd(null);
                      setSelectedDpc(null);
                      setSelectedDprt(null);
                      setSearchTerm('');
                    }}
                    className="font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {activeDapilOverview.dpdInduk}
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </>
              ) : (
                dapilsList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDapilId(null);
                        setSelectedDpd(null);
                        setSelectedDpc(null);
                        setSelectedDprt(null);
                        setSearchTerm('');
                      }}
                      className="inline-flex items-center gap-1 font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>Daftar Dapil</span>
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </>
                )
              )}

              <button
                type="button"
                onClick={() => {
                  setSelectedDpd(null);
                  setSelectedDpc(null);
                  setSelectedDprt(null);
                  setSearchTerm('');
                }}
                className={`font-bold cursor-pointer ${
                  !selectedDpd && !selectedDpc && !selectedDprt
                    ? 'text-slate-900 dark:text-white'
                    : 'text-[#1A3282] dark:text-blue-400 hover:underline'
                }`}
              >
                {activeDapilOverview.namaDapil}
              </button>

              {activeTree && activeTree.dpdList.length > 1 && effectiveDpdName && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDpc(null);
                      setSelectedDprt(null);
                      setSearchTerm('');
                    }}
                    className={`font-bold cursor-pointer ${
                      !selectedDpc && !selectedDprt
                        ? 'text-slate-900 dark:text-white'
                        : 'text-[#1A3282] dark:text-blue-400 hover:underline'
                    }`}
                  >
                    {effectiveDpdName}
                  </button>
                </>
              )}

              {selectedDpc && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDprt(null);
                      setSearchTerm('');
                    }}
                    className={`font-bold cursor-pointer ${
                      !selectedDprt
                        ? 'text-slate-900 dark:text-white'
                        : 'text-[#1A3282] dark:text-blue-400 hover:underline'
                    }`}
                  >
                    Kec. {selectedDpc}
                  </button>
                </>
              )}

              {selectedDprt && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-900 dark:text-white">{selectedDprt}</span>
                </>
              )}
            </div>

            {/* Judul Dapil, Search & Tombol Tambah TPS */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {activeDapilOverview.namaDapil}
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00] border border-blue-200/60 dark:border-blue-800/60">
                    {activeDapilOverview.kuotaKursi} Kursi
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    TPS Masuk:{' '}
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      {activeDapilOverview.submittedTps}/{activeDapilOverview.totalTps.toLocaleString('id-ID')}
                    </strong>
                  </span>
                  <span>
                    Suara Sah:{' '}
                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                      {activeDapilOverview.suaraSah.toLocaleString('id-ID')}
                    </strong>
                  </span>
                  <span className="font-bold text-[#1A3282] dark:text-[#FFDD00]">
                    NasDem:{' '}
                    <strong className="font-mono">
                      {activeDapilOverview.nasdemVotes.toLocaleString('id-ID')}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {dapilInnerTab === 'tps' && activeTree && (
                  <div className="relative min-w-[210px] sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Cari Desa / Kecamatan..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                    />
                  </div>
                )}

                {dapilInnerTab === 'tps' && (
                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddForm ? 'Tutup Form' : 'Tambah TPS'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Switcher di Dalam Dapil: Lokasi TPS vs Kertas Suara Dapil */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setDapilInnerTab('tps')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  dapilInnerTab === 'tps'
                    ? 'bg-[#1A3282] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Lokasi TPS &amp; Input Suara</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDapilInnerTab('ballot');
                  setShowAddForm(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  dapilInnerTab === 'ballot'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Kertas Suara ({activeDapilOverview.namaDapil})</span>
              </button>
            </div>

            {/* Form Tambah TPS di Dalam Dapil */}
            {showAddForm && (
              <form
                onSubmit={handleGenerateTps}
                className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-[#1A3282]/25 space-y-3 text-xs"
              >
                <div className="font-bold text-slate-900 dark:text-white">
                  Tambah Lokasi TPS di {activeDapilOverview.namaDapil}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={formDpd}
                    onChange={(e) => setFormDpd(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    {allowedRegions.map((r) => (
                      <option key={r.dpd} value={r.dpd}>
                        {r.dpd}
                      </option>
                    ))}
                  </select>
                  <select
                    value={formDpc}
                    onChange={(e) => setFormDpc(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    {availableSubdistricts.map((s) => (
                      <option key={s.name} value={s.name}>
                        Kec. {s.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={formDprt}
                    onChange={(e) => setFormDprt(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    {availableVillages.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">
                      Dari TPS No.
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={genStart}
                      onChange={(e) =>
                        setGenStart(Math.max(1, parseInt(e.target.value || '1', 10) || 1))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">
                      Sampai TPS No.
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={genEnd}
                      onChange={(e) =>
                        setGenEnd(Math.max(1, parseInt(e.target.value || '1', 10) || 1))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">
                      DPT / TPS
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={genDpt}
                      onChange={(e) =>
                        setGenDpt(Math.max(0, parseInt(e.target.value || '0', 10) || 0))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Jenis</label>
                    <select
                      value={genJenis}
                      onChange={(e) => setGenJenis(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    >
                      <option value="REGULER">Reguler</option>
                      <option value="LOKSUS">Loksus</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={isAddingTps || !formDprt}
                    className="px-4 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white font-bold cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {isAddingTps ? 'Menyimpan...' : 'Simpan TPS'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Body Grid Kotak-Kotak atau Kertas Suara di Dalam Pembungkus Dapil */}
          <div className="p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-950/40">
            {dapilInnerTab === 'ballot' ? (
              <KsnDapilBallotSheetView
                eventId={eventId}
                eventYear={eventYear}
                dapil={activeDapilOverview}
                canManageMaster={canManageMaster}
                refreshVersion={refreshVersion}
                showToast={showToast}
              />
            ) : loadingTree && !activeTree ? (
              <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center text-xs text-slate-500">
                Memuat kotak wilayah &amp; alokasi TPS untuk {activeDapilOverview.namaDapil}...
              </div>
            ) : !activeTree || activeTree.dpdList.length === 0 ? (
              <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center text-xs text-slate-500">
                Belum ada lokasi TPS di {activeDapilOverview.namaDapil}.
              </div>
            ) : searchTerm.trim() ? (
              /* ---- GRID HASIL PENCARIAN DESA/KELURAHAN ---- */
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Hasil pencarian &ldquo;{searchTerm.trim()}&rdquo; ({searchVillageResults.length} Desa/Kelurahan):
                </div>
                {searchVillageResults.length === 0 ? (
                  <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center text-xs text-slate-500">
                    Tidak ditemukan Desa atau Kecamatan yang cocok.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {searchVillageResults.map((v) => (
                      <div
                        key={`${v.dpd}|${v.dpc}|${v.dprt}`}
                        onClick={() => handleOpenVillageGrid(v.dpd, v.dpc, v.dprt)}
                        className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#1A3282] dark:hover:border-[#FFDD00]/70 shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between gap-3 group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-[#1A3282] dark:group-hover:text-[#FFDD00] truncate">
                              {v.dprt}
                            </h5>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 shrink-0">
                              {v.totalTps} TPS
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 truncate">
                            Kec. {v.dpc} · {v.dpd}
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">
                            Masuk: <strong className="font-mono text-slate-800 dark:text-slate-200">{v.submittedTps}/{v.totalTps}</strong>
                          </span>
                          <span className="font-bold text-[#1A3282] dark:text-[#FFDD00]">
                            Buka TPS &raquo;
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : activeVilItem && selectedDprt && selectedDpc && effectiveDpdName ? (
              /* ---- LEVEL 4 GRID: KOTAK TPS DI DALAM 1 DESA/KELURAHAN ---- */
              <div className="space-y-3.5 animate-tab-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Daftar TPS di {activeVilItem.dprt} ({activeVilItem.totalTps} TPS)
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDprt(null)}
                    className="text-xs font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    &laquo; Kembali ke Desa di Kec. {selectedDpc}
                  </button>
                </div>

                {loadingVillageTps && currentVillageTps.length === 0 ? (
                  <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                    Memuat kotak TPS {activeVilItem.dprt}...
                  </div>
                ) : currentVillageTps.length === 0 ? (
                  <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                    Belum ada TPS di {activeVilItem.dprt}.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {currentVillageTps.map((tps) => (
                      <div
                        key={tps.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-black text-base text-[#1A3282] dark:text-[#FFDD00]">
                                TPS {tps.nomorTps}
                              </span>
                              {tps.status === 'VERIFIED' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Terverifikasi
                                </span>
                              ) : tps.status === 'SUBMITTED' ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                                  Sudah Diisi
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500">
                                  Kosong
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-1.5 space-y-0.5">
                              <div>
                                DPT: <strong className="font-mono text-slate-800 dark:text-slate-200">{tps.jumlahDpt}</strong> · Foto:{' '}
                                <strong className="font-mono text-emerald-600 dark:text-emerald-400">{tps.photoCount}</strong>
                              </div>
                              <div>
                                Sah: <strong className="font-mono text-slate-800 dark:text-slate-200">{tps.suaraSah.toLocaleString('id-ID')}</strong> · NasDem:{' '}
                                <strong className="font-mono text-[#1A3282] dark:text-[#FFDD00]">
                                  {tps.nasdemVotes.toLocaleString('id-ID')}
                                </strong>
                              </div>
                            </div>
                          </div>
                          {canManageMaster && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteTps(
                                  selectedDapilId,
                                  effectiveDpdName,
                                  selectedDpc,
                                  selectedDprt,
                                  tps.id,
                                  tps.nomorTps
                                )
                              }
                              className="p-1 text-slate-400 hover:text-rose-500 rounded cursor-pointer"
                              title="Hapus TPS"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setActiveTpsModal({
                              tpsId: tps.id,
                              dapilId: selectedDapilId,
                              dpd: effectiveDpdName,
                              dpc: selectedDpc,
                              dprt: selectedDprt,
                            })
                          }
                          className="w-full py-2 px-3 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Catat Suara &amp; Upload Foto</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : activeDpcItem && effectiveDpdName ? (
              /* ---- LEVEL 3 GRID: KOTAK DESA/KELURAHAN DI DALAM 1 KECAMATAN ---- */
              <div className="space-y-3.5 animate-tab-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Pilih Desa / Kelurahan di Kec. {activeDpcItem.dpc} ({activeDpcItem.totalDesa} Desa/Kel ·{' '}
                    {activeDpcItem.totalTps} TPS)
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDpc(null)}
                    className="text-xs font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    &laquo; Kembali ke Kecamatan
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {activeDpcItem.villages.map((vil) => {
                    const pct =
                      vil.totalTps > 0
                        ? Math.min(100, Math.round((vil.submittedTps / vil.totalTps) * 100))
                        : 0;

                    return (
                      <div
                        key={vil.dprt}
                        onClick={() =>
                          handleOpenVillageGrid(effectiveDpdName, activeDpcItem.dpc, vil.dprt)
                        }
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#1A3282] dark:hover:border-[#FFDD00]/70 transition-all shadow-2xs hover:shadow-xs cursor-pointer flex flex-col justify-between gap-3 group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-[#1A3282] dark:group-hover:text-[#FFDD00] transition-colors truncate">
                              {vil.dprt}
                            </h5>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 shrink-0">
                              {vil.totalTps} TPS
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-2.5">
                            <div
                              className="h-full bg-[#1A3282] dark:bg-[#FFDD00]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[10.5px] pt-1">
                          <div>
                            <span className="text-slate-400 block">Masuk</span>
                            <strong className="font-mono text-slate-800 dark:text-slate-200">
                              {vil.submittedTps}/{vil.totalTps}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Sah</span>
                            <strong className="font-mono text-slate-800 dark:text-slate-200">
                              {vil.suaraSah.toLocaleString('id-ID')}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">NasDem</span>
                            <strong className="font-mono text-[#1A3282] dark:text-[#FFDD00]">
                              {vil.nasdemVotes.toLocaleString('id-ID')}
                            </strong>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 font-mono">{vil.photoCount} Foto</span>
                          <span className="font-bold text-[#1A3282] dark:text-blue-400">
                            Buka TPS &raquo;
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : activeDpdItem ? (
              /* ---- LEVEL 2 GRID: KOTAK KECAMATAN DI DALAM 1 KAB/KOTA ---- */
              <div className="space-y-3.5 animate-tab-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Pilih Kecamatan di {activeDpdItem.dpd} ({activeDpdItem.totalKecamatan} Kec ·{' '}
                    {activeDpdItem.totalDesa} Desa/Kel ·{' '}
                    {activeDpdItem.totalTps.toLocaleString('id-ID')} TPS)
                  </div>
                  {activeTree.dpdList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDpd(null)}
                      className="text-xs font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      &laquo; Kembali ke Daftar Kab/Kota
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {activeDpdItem.subdistricts.map((sub) => {
                    const pct =
                      sub.totalTps > 0
                        ? Math.min(100, Math.round((sub.submittedTps / sub.totalTps) * 100))
                        : 0;

                    return (
                      <div
                        key={sub.dpc}
                        onClick={() => setSelectedDpc(sub.dpc)}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#1A3282] dark:hover:border-[#FFDD00]/70 transition-all shadow-2xs hover:shadow-xs cursor-pointer flex flex-col justify-between gap-3 group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h5 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-[#1A3282] dark:group-hover:text-[#FFDD00] transition-colors truncate">
                                Kec. {sub.dpc}
                              </h5>
                              <span className="text-[11px] text-slate-400 block mt-0.5">
                                {sub.totalDesa} Desa/Kelurahan
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 shrink-0">
                              {sub.totalTps} TPS
                            </span>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-2.5">
                            <div
                              className="h-full bg-[#1A3282] dark:bg-[#FFDD00]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[10.5px] pt-1">
                          <div>
                            <span className="text-slate-400 block">Masuk</span>
                            <strong className="font-mono text-slate-800 dark:text-slate-200">
                              {sub.submittedTps}/{sub.totalTps}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Sah</span>
                            <strong className="font-mono text-slate-800 dark:text-slate-200">
                              {sub.suaraSah.toLocaleString('id-ID')}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">NasDem</span>
                            <strong className="font-mono text-[#1A3282] dark:text-[#FFDD00]">
                              {sub.nasdemVotes.toLocaleString('id-ID')}
                            </strong>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 font-mono">{sub.photoCount} Foto</span>
                          <span className="font-bold text-[#1A3282] dark:text-blue-400">
                            Lihat Desa &raquo;
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* ---- LEVEL 1 GRID: KOTAK KABUPATEN/KOTA DI DALAM DAPIL (MIS. 15 KAB/KOTA DPR RI) ---- */
              <div className="space-y-3.5 animate-tab-enter">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Pilih Kabupaten / Kota di {activeDapilOverview.namaDapil} (
                  {activeTree.totalKabKota} Kab/Kota · {activeTree.totalKecamatan} Kec ·{' '}
                  {activeTree.totalDesa.toLocaleString('id-ID')} Desa/Kel ·{' '}
                  {activeTree.totalTps.toLocaleString('id-ID')} TPS)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {activeTree.dpdList.map((dpdItem) => {
                    const pct =
                      dpdItem.totalTps > 0
                        ? Math.min(100, Math.round((dpdItem.submittedTps / dpdItem.totalTps) * 100))
                        : 0;

                    return (
                      <div
                        key={dpdItem.dpd}
                        onClick={() => setSelectedDpd(dpdItem.dpd)}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#1A3282] dark:hover:border-[#FFDD00]/70 transition-all shadow-2xs hover:shadow-xs cursor-pointer flex flex-col justify-between gap-3 group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00] flex items-center justify-center shrink-0 mt-0.5">
                                <Building2 className="w-3.5 h-3.5" />
                              </span>
                              <div className="min-w-0">
                                <h5 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-[#1A3282] dark:group-hover:text-[#FFDD00] transition-colors line-clamp-2 leading-snug">
                                  {dpdItem.dpd}
                                </h5>
                                <span className="text-[10.5px] text-slate-400 block mt-0.5">
                                  {dpdItem.totalKecamatan} Kec · {dpdItem.totalDesa} Desa/Kel
                                </span>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 shrink-0">
                              {dpdItem.totalTps.toLocaleString('id-ID')} TPS
                            </span>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-3">
                            <div
                              className="h-full bg-[#1A3282] dark:bg-[#FFDD00]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[10.5px] pt-1">
                          <div>
                            <span className="text-slate-400 block">Masuk</span>
                            <strong className="font-mono text-slate-800 dark:text-slate-200">
                              {dpdItem.submittedTps}/{dpdItem.totalTps}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Sah</span>
                            <strong className="font-mono text-slate-800 dark:text-slate-200">
                              {dpdItem.suaraSah.toLocaleString('id-ID')}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">NasDem</span>
                            <strong className="font-mono text-[#1A3282] dark:text-[#FFDD00]">
                              {dpdItem.nasdemVotes.toLocaleString('id-ID')}
                            </strong>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 font-mono">{dpdItem.photoCount} Foto</span>
                          <span className="font-bold text-[#1A3282] dark:text-blue-400">
                            Lihat Kecamatan &raquo;
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Input Hasil Akhir & Upload Foto C.Hasil TPS */}
      <KsnTpsResultModal
        tpsId={activeTpsModal?.tpsId || null}
        level={level}
        onClose={() => setActiveTpsModal(null)}
        onSaved={() => {
          if (activeTpsModal) {
            fetchDapilTree(activeTpsModal.dapilId);
            fetchVillageTps(
              activeTpsModal.dapilId,
              activeTpsModal.dpd,
              activeTpsModal.dpc,
              activeTpsModal.dprt
            );
          }
          loadDapils();
        }}
        showToast={showToast}
      />
    </div>
  );
};
