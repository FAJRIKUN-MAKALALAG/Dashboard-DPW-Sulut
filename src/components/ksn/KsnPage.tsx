import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Flag,
  Loader2,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Vote,
} from 'lucide-react';
import {
  KsnDapil,
  KsnDummyStatus,
  KsnElectionEvent,
  KsnService,
} from '../../services/ksnService';
import { UserSession } from '../../types';
import { KsnPartiesOverviewTab } from './KsnPartiesOverviewTab';
import { KsnBallotSheetTab } from './KsnBallotSheetTab';
import { KsnDapilTpsTab } from './KsnDapilTpsTab';

type KsnSimpleTab = 'parties' | 'ballot_sheet' | 'dapil_tps';

interface KsnPageProps {
  session: UserSession;
  showToast?: (msg: string) => void;
}

export const KsnPage: React.FC<KsnPageProps> = ({ session, showToast }) => {
  const [subTab, setSubTab] = useState<KsnSimpleTab>('parties');
  const [events, setEvents] = useState<KsnElectionEvent[]>([]);
  const [activeEventId, setActiveEventId] = useState<string>('');
  const [dapils, setDapils] = useState<KsnDapil[]>([]);
  const [loadingMaster, setLoadingMaster] = useState<boolean>(true);
  const [seedingDefault, setSeedingDefault] = useState<boolean>(false);
  const autoSetupRef = useRef<boolean>(false);

  // State simulasi live data dummy (manual start; berjalan bertahap tiap 5 detik saat dijalankan)
  const [simStatus, setSimStatus] = useState<KsnDummyStatus | null>(null);
  const [simRunning, setSimRunning] = useState<boolean>(false);
  const [batchSize, setBatchSize] = useState<number>(120);
  const [recentLocations, setRecentLocations] = useState<string[]>([]);
  const [liveRefreshVersion, setLiveRefreshVersion] = useState<number>(0);
  const [isResettingSim, setIsResettingSim] = useState<boolean>(false);
  const tickInFlightRef = useRef<boolean>(false);

  const canManageMaster =
    session.role === 'SUPER_ADMIN' ||
    (session.role === 'KSN' && (!session.dpdAccess || session.dpdAccess === 'ALL'));

  const loadMaster = useCallback(async () => {
    try {
      let evs = await KsnService.getEvents();
      const hasDummy = evs.some((e) => e.jenis === 'DUMMY');
      const hasDefault = evs.some((e) => e.jenis === 'DEFAULT');

      if ((!hasDummy || !hasDefault) && canManageMaster && !autoSetupRef.current) {
        autoSetupRef.current = true;
        setSeedingDefault(true);
        try {
          await KsnService.setupDummyAndDefault();
          evs = await KsnService.getEvents();
        } finally {
          setSeedingDefault(false);
        }
      }

      setEvents(evs);
      const targetEvId =
        activeEventId && evs.some((e) => e.id === activeEventId)
          ? activeEventId
          : evs.find((e) => e.jenis === 'DUMMY')?.id || evs[0]?.id || '';
      if (targetEvId && targetEvId !== activeEventId) {
        setActiveEventId(targetEvId);
      }

      if (targetEvId) {
        const dList = await KsnService.getDapils(targetEvId);
        setDapils(dList);
      } else {
        setDapils([]);
      }
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal memuat data Komisi Saksi NasDem.');
    } finally {
      setLoadingMaster(false);
    }
  }, [activeEventId, canManageMaster, showToast]);

  useEffect(() => {
    loadMaster();
  }, [loadMaster]);

  const activeEvent = events.find((e) => e.id === activeEventId);
  const isDummyEvent = activeEvent?.jenis === 'DUMMY';

  // Muat status awal simulasi ketika berpindah ke periode DATA DUMMY (tanpa otomatis memulai simulasi)
  useEffect(() => {
    setSimRunning(false);
    if (!activeEventId || !isDummyEvent) {
      setSimStatus(null);
      setRecentLocations([]);
      return;
    }
    let cancelled = false;
    KsnService.getDummyStatus(activeEventId)
      .then((status) => {
        if (!cancelled) {
          setSimStatus(status);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeEventId, isDummyEvent]);

  const executeOneTick = useCallback(async () => {
    if (!activeEventId || !isDummyEvent || !canManageMaster) return;
    if (tickInFlightRef.current) return;
    tickInFlightRef.current = true;
    try {
      const res = await KsnService.tickDummySimulation(activeEventId, batchSize);
      setSimStatus({
        eventId: activeEventId,
        totalTps: res.totalTps,
        submittedTps: res.totalSubmittedTps,
        percent: res.percent,
        done: res.done,
      });
      if (res.recentLocations.length > 0) {
        setRecentLocations(res.recentLocations);
      }
      if (res.processedTps > 0) {
        setLiveRefreshVersion((v) => v + 1);
      }
      if (res.done) {
        setSimRunning(false);
      }
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal memproses batch simulasi data dummy.');
      setSimRunning(false);
    } finally {
      tickInFlightRef.current = false;
    }
  }, [activeEventId, isDummyEvent, canManageMaster, batchSize, showToast]);

  // Timer otomatis tiap 5 detik saat simulasi DATA DUMMY aktif & belum 100%
  useEffect(() => {
    if (!isDummyEvent || !simRunning || !canManageMaster || simStatus?.done) {
      return;
    }
    const timer = window.setInterval(() => {
      executeOneTick();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isDummyEvent, simRunning, canManageMaster, simStatus?.done, executeOneTick]);

  const handleResetSimulation = async () => {
    if (!activeEventId || !isDummyEvent || isResettingSim) return;
    setSimRunning(false);
    setIsResettingSim(true);
    try {
      const status = await KsnService.resetDummySimulation(activeEventId);
      setSimStatus(status);
      setRecentLocations([]);
      setLiveRefreshVersion((v) => v + 1);
      showToast?.('Data simulasi dummy dikembalikan ke 0%. Klik Mulai untuk menjalankan lagi.');
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal mereset simulasi data dummy.');
    } finally {
      setIsResettingSim(false);
    }
  };

  return (
    <div className="ksn-sharp-ui space-y-4 pb-8 animate-page-enter">
      {/* Header Komisi Saksi NasDem */}
      <div className="relative overflow-hidden p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1A3282] to-[#132561] text-[#FFDD00] flex items-center justify-center shrink-0 shadow-xs ring-1 ring-[#1A3282]/20">
            <Vote className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-heading font-bold text-slate-900 dark:text-white tracking-tight">
                Komisi Saksi NasDem (KSN)
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#1A3282] dark:text-[#FFDD00] text-[10px] font-bold uppercase tracking-wider border border-blue-200/70 dark:border-blue-800/70">
                DPW Sulut
              </span>
              {isDummyEvent && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[10px] font-black uppercase tracking-wider border border-amber-300 dark:border-amber-700">
                  DATA DUMMY
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pantau total suara partai, susunan kertas suara (DPR RI / DPRD Prov / Kab-Kota), serta hasil &amp; foto TPS per Dapil.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {seedingDefault ? (
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-blue-300 text-xs font-bold border border-blue-200/70 dark:border-blue-800">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Menyiapkan Master Default &amp; Data Dummy...</span>
            </span>
          ) : loadingMaster && events.length === 0 ? (
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Memuat periode...</span>
            </span>
          ) : events.length > 0 ? (
            <select
              value={activeEventId}
              onChange={(e) => setActiveEventId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1A3282]/30"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.nama} ({ev.tahun})
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      {/* Banner & Kontrol Simulasi Data Dummy Masuk Tiap 5 Detik */}
      {isDummyEvent && (
        <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/25 border border-amber-300/90 dark:border-amber-800/70 shadow-2xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  {simRunning && !simStatus?.done && (
                    <span className="w-2 h-2 rounded-full bg-emerald-700 animate-ping" />
                  )}
                  DATA DUMMY · SIMULASI REAL-TIME
                </span>
                <span className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  {simStatus?.done
                    ? 'Semua 8.240 TPS selesai terinput'
                    : simRunning
                    ? 'Suara & calon dummy masuk otomatis tiap 5 detik...'
                    : (simStatus?.submittedTps ?? 0) > 0
                    ? 'Simulasi dijeda (klik Lanjutkan untuk meneruskan)'
                    : 'Simulasi nonaktif (klik Mulai untuk menjalankan)'}
                </span>
              </div>

              <div className="text-[11px] text-amber-900/80 dark:text-amber-300/85 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Progres:{' '}
                  <strong className="font-mono text-amber-950 dark:text-amber-100">
                    {(simStatus?.submittedTps ?? 0).toLocaleString('id-ID')} /{' '}
                    {(simStatus?.totalTps ?? 8240).toLocaleString('id-ID')} TPS (
                    {(simStatus?.percent ?? 0).toFixed(1)}%)
                  </strong>
                </span>
                {recentLocations.length > 0 && (
                  <span className="truncate max-w-xl">
                    Masuk terbaru: <strong>{recentLocations.join(' · ')}</strong>
                  </span>
                )}
              </div>
            </div>

            {canManageMaster && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={batchSize}
                  onChange={(e) => setBatchSize(parseInt(e.target.value, 10) || 120)}
                  className="px-2.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100"
                  title="Jumlah TPS masuk setiap 5 detik"
                >
                  <option value={40}>Santai: 40 TPS / 5 dtk</option>
                  <option value={120}>Normal: 120 TPS / 5 dtk</option>
                  <option value={350}>Cepat: 350 TPS / 5 dtk</option>
                </select>

                <button
                  type="button"
                  disabled={simStatus?.done}
                  onClick={() => {
                    if (!simRunning) {
                      setSimRunning(true);
                      executeOneTick();
                    } else {
                      setSimRunning(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                    simRunning && !simStatus?.done
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-[#1A3282] hover:bg-[#21409A] text-white'
                  }`}
                >
                  {simRunning && !simStatus?.done ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{(simStatus?.submittedTps ?? 0) > 0 ? 'Lanjutkan' : 'Mulai'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isResettingSim}
                  onClick={handleResetSimulation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-amber-950 dark:text-amber-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isResettingSim ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>{isResettingSim ? 'Mereset...' : 'Reset 0%'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="w-full h-2 rounded-full bg-amber-200/70 dark:bg-amber-950 overflow-hidden">
            <div
              className="h-full bg-[#1A3282] dark:bg-[#FFDD00] transition-all duration-500"
              style={{ width: `${Math.min(100, simStatus?.percent ?? 0)}%` }}
            />
          </div>
        </div>
      )}

      {/* 3 Halaman Sederhana */}
      <div className="grid grid-cols-3 gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        {(
          [
            { id: 'parties' as KsnSimpleTab, label: '1. Suara Partai', icon: <Flag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> },
            { id: 'ballot_sheet' as KsnSimpleTab, label: '2. Kertas Suara', icon: <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> },
            { id: 'dapil_tps' as KsnSimpleTab, label: '3. Dapil & TPS', icon: <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> },
          ]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-1.5 sm:px-3 py-2 sm:py-3 rounded-xl text-[10.5px] sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-2 cursor-pointer transition-all ${
              subTab === tab.id
                ? 'bg-[#1A3282] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.icon}
            <span className="truncate">{tab.label}</span>
          </button>
        ))}
      </div>

      {loadingMaster && events.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center space-y-2.5 ksn-view-enter">
          <Loader2 className="w-6 h-6 animate-spin text-[#1A3282] dark:text-[#FFDD00] mx-auto" />
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Memuat data Komisi Saksi NasDem...
          </div>
        </div>
      ) : (
        <div key={`${activeEventId}-${subTab}`} className="ksn-view-enter">
          {subTab === 'parties' && (
            <KsnPartiesOverviewTab
              eventId={activeEventId}
              canManageMaster={canManageMaster}
              onReloadMaster={loadMaster}
              refreshVersion={liveRefreshVersion}
              showToast={showToast}
            />
          )}

          {subTab === 'ballot_sheet' && (
            <KsnBallotSheetTab
              eventId={activeEventId}
              eventYear={activeEvent?.tahun || 2029}
              dapils={dapils}
              canManageMaster={canManageMaster}
              refreshVersion={liveRefreshVersion}
              showToast={showToast}
            />
          )}

          {subTab === 'dapil_tps' && (
            <KsnDapilTpsTab
              eventId={activeEventId}
              eventYear={activeEvent?.tahun || 2029}
              session={session}
              canManageMaster={canManageMaster}
              refreshVersion={liveRefreshVersion}
              showToast={showToast}
            />
          )}
        </div>
      )}
    </div>
  );
};
