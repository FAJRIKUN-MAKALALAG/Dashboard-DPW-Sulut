import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Minus, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { resolveImageUrl } from '../../utils/imageUtils';
import {
  ElectionLevel,
  KsnDapilBallotSheetResponse,
  KsnService,
} from '../../services/ksnService';

export interface KsnBallotDapilTarget {
  id: string;
  level: ElectionLevel;
  namaDapil: string;
  dpdInduk: string;
  kuotaKursi: number;
}

interface KsnDapilBallotSheetViewProps {
  eventId: string;
  eventYear?: number;
  dapil: KsnBallotDapilTarget | null;
  canManageMaster: boolean;
  refreshVersion?: number;
  showToast?: (msg: string) => void;
}

const LEVEL_BANNER_META: Record<
  ElectionLevel,
  { title: string; badge: string; bgClass: string; textClass: string }
> = {
  DPR_RI: {
    title: 'ANGGOTA DEWAN PERWAKILAN RAKYAT REPUBLIK INDONESIA',
    badge: 'DPR RI · SULAWESI UTARA',
    bgClass: 'bg-gradient-to-r from-amber-400 via-[#FFDD00] to-amber-400',
    textClass: 'text-slate-950',
  },
  DPRD_PROV: {
    title: 'ANGGOTA DEWAN PERWAKILAN RAKYAT DAERAH PROVINSI SULAWESI UTARA',
    badge: 'DPRD PROVINSI SULUT',
    bgClass: 'bg-gradient-to-r from-[#142766] via-[#1A3282] to-[#1f3b96]',
    textClass: 'text-white',
  },
  DPRD_KABKOTA: {
    title: 'ANGGOTA DEWAN PERWAKILAN RAKYAT DAERAH KABUPATEN / KOTA',
    badge: 'DPRD KABUPATEN / KOTA',
    bgClass: 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-800',
    textClass: 'text-white',
  },
};

export const KsnDapilBallotSheetView: React.FC<KsnDapilBallotSheetViewProps> = ({
  eventId,
  eventYear = 2024,
  dapil,
  canManageMaster,
  refreshVersion = 0,
  showToast,
}) => {
  const [sheet, setSheet] = useState<KsnDapilBallotSheetResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Modal Edit Caleg per Partai & Dapil
  const [editingParty, setEditingParty] = useState<{
    partyId: string;
    nomorUrut: number;
    singkatan: string;
    namaPartai: string;
  } | null>(null);
  const [candRows, setCandRows] = useState<
    { id?: string; nomorUrut: number; namaCaleg: string; jenisKelamin: string }[]
  >([]);
  const [bulkCount, setBulkCount] = useState<number>(6);
  const [savingCands, setSavingCands] = useState<boolean>(false);
  const candListRef = useRef<HTMLDivElement | null>(null);

  const loadSheet = useCallback(async (silent = false) => {
    if (!dapil?.id) {
      setSheet(null);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const res = await KsnService.getDapilBallotSheet(dapil.id);
      setSheet(res);
    } catch (err: any) {
      if (!silent) showToast?.(err?.message || 'Gagal memuat kertas suara.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [dapil?.id, showToast]);

  useEffect(() => {
    loadSheet(false);
  }, [loadSheet]);

  useEffect(() => {
    if (refreshVersion > 0) {
      loadSheet(true);
    }
  }, [refreshVersion, loadSheet]);

  const openEditCandidates = (party: KsnDapilBallotSheetResponse['parties'][number]) => {
    setEditingParty({
      partyId: party.id,
      nomorUrut: party.nomorUrut,
      singkatan: party.singkatan,
      namaPartai: party.namaPartai,
    });
    const rows = party.candidates.map((c) => ({
      id: c.id,
      nomorUrut: c.nomorUrut,
      namaCaleg: c.namaCaleg,
      jenisKelamin: c.jenisKelamin || 'L',
    }));
    setCandRows(rows);
    setBulkCount(Math.max(rows.length, dapil?.kuotaKursi || 6));
  };

  const handleSetRowCount = () => {
    const next = [...candRows];
    while (next.length < bulkCount) {
      next.push({ nomorUrut: next.length + 1, namaCaleg: '', jenisKelamin: 'L' });
    }
    setCandRows(next.slice(0, bulkCount));
  };

  const handleSaveCandidates = async () => {
    if (!eventId || !dapil || !editingParty) return;
    setSavingCands(true);
    try {
      await KsnService.saveCandidatesBulk({
        eventId,
        dapilId: dapil.id,
        partyId: editingParty.partyId,
        candidates: candRows.filter((r) => r.namaCaleg.trim()),
      });
      showToast?.(`Daftar caleg ${editingParty.singkatan} di ${dapil.namaDapil} disimpan.`);
      setEditingParty(null);
      await loadSheet();
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menyimpan daftar caleg.');
    } finally {
      setSavingCands(false);
    }
  };

  if (!dapil) {
    return (
      <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center text-xs text-slate-500">
        Dapil belum tersedia untuk pilihan ini.
      </div>
    );
  }

  if (loading && !sheet) {
    return (
      <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center space-y-2.5 ksn-view-enter">
        <Loader2 className="w-6 h-6 animate-spin text-[#1A3282] dark:text-[#FFDD00] mx-auto" />
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Memuat kertas suara {dapil.namaDapil}...
        </div>
      </div>
    );
  }

  if (!sheet) {
    return (
      <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center text-xs text-slate-500">
        Kertas suara belum tersedia untuk {dapil.namaDapil}.
      </div>
    );
  }

  const level = sheet.dapil.level;
  const kabLabel = sheet.dapil.dpdInduk && sheet.dapil.dpdInduk !== 'ALL' ? sheet.dapil.dpdInduk : '';
  const meta = LEVEL_BANNER_META[level];

  return (
    <>
      <div
        key={sheet.dapil.id}
        className={`ksn-view-enter rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-sm transition-opacity duration-200 ${
          loading ? 'opacity-65' : 'opacity-100'
        }`}
      >
        {/* Kop Resmi Kertas Suara */}
        <div className={`${meta.bgClass} ${meta.textClass} px-5 py-5 text-center relative`}>
          <div className="inline-block px-2.5 py-0.5 rounded-full bg-black/10 text-[10px] font-extrabold tracking-[0.18em] uppercase mb-1.5">
            {level === 'DPRD_KABKOTA' && kabLabel
              ? `DPRD ${kabLabel.toUpperCase()}`
              : meta.badge}
          </div>
          <div className="text-[11px] sm:text-xs font-extrabold tracking-[0.22em] uppercase opacity-90">
            SURAT SUARA PEMILIHAN UMUM
          </div>
          <h3 className="text-sm sm:text-lg font-black tracking-wide uppercase mt-0.5">
            {level === 'DPRD_KABKOTA' && kabLabel
              ? `ANGGOTA DEWAN PERWAKILAN RAKYAT DAERAH ${kabLabel.toUpperCase()}`
              : meta.title}
          </h3>
          <div className="text-xs font-black tracking-[0.2em] mt-1 opacity-90">
            TAHUN {eventYear}
          </div>
        </div>

        {/* Sub-Header Daerah Pemilihan & Cakupan Wilayah */}
        <div className="bg-slate-50/90 dark:bg-slate-950/70 border-y border-slate-200 dark:border-slate-800 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-center sm:text-left">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
              DAERAH PEMILIHAN
            </span>
            <span className="text-sm sm:text-base font-black uppercase text-slate-900 dark:text-white tracking-wide">
              {sheet.dapil.namaDapil}{' '}
              <span className="text-xs font-bold text-[#1A3282] dark:text-[#FFDD00]">
                ({sheet.dapil.kuotaKursi} Kursi)
              </span>
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
              {level === 'DPR_RI'
                ? 'Cakupan: Seluruh Sulawesi Utara (15 Kab/Kota)'
                : level === 'DPRD_PROV'
                ? `Cakupan: ${sheet.dapil.areas.map((a) => a.dpd).join(', ')}`
                : `Kecamatan: ${sheet.dapil.areas.map((a) => a.dpc).join(', ')}`}
            </span>
          </div>
          <div className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 font-semibold self-center sm:self-auto shrink-0">
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A3282] dark:text-[#FFDD00]" />}
            <span>TPS Terinput:</span>
            <strong className="font-mono tabular-nums text-[#1A3282] dark:text-[#FFDD00]">
              {sheet.submittedTps} / {sheet.totalTps.toLocaleString('id-ID')}
            </strong>
          </div>
        </div>

        {/* Grid 2 Kolom di Mobile / 3 Kolom di Desktop Surat Suara dengan Logo Besar di Tengah Atas */}
        <div className="p-2.5 sm:p-5 grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 bg-slate-50/50 dark:bg-slate-950/40">
          {sheet.parties.map((party) => {
            const resolvedLogo = resolveImageUrl(party.logoUrl);

            return (
              <div
                key={party.id}
                className="rounded-xl bg-white dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xs transition-all border border-slate-200/90 dark:border-slate-800"
              >
                {/* Header Kotak Partai: Nomor Urut di Kiri Atas, Logo Besar di Tengah Atas, Nama Resmi Partai di Bawah Logo */}
                <div className="relative px-2.5 sm:px-4 pt-3 sm:pt-4 pb-2.5 sm:pb-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-col items-center text-center gap-1.5 sm:gap-2.5">
                  <span className="absolute top-2 left-2 sm:top-3 sm:left-3 w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs sm:text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
                    {party.nomorUrut}
                  </span>

                  <div className="w-16 h-16 sm:w-24 sm:h-24 aspect-square rounded-none bg-white flex items-center justify-center overflow-hidden p-1 shrink-0">
                    {resolvedLogo ? (
                      <img
                        src={resolvedLogo}
                        alt={party.singkatan}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="w-full h-full rounded-none bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-[11px] sm:text-sm font-black text-center leading-tight px-1">
                        {party.singkatan.slice(0, 6).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="w-full min-w-0">
                    <div className="text-[10px] sm:text-xs font-extrabold uppercase leading-tight sm:leading-snug text-slate-900 dark:text-white line-clamp-2">
                      {party.namaPartai}
                    </div>
                  </div>
                </div>

                {/* Baris Suara Partai */}
                <div className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-bold">
                  <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                    {resolvedLogo ? (
                      <img
                        src={resolvedLogo}
                        alt=""
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-none object-contain shrink-0"
                      />
                    ) : (
                      <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-400 shrink-0" />
                    )}
                    <span className="uppercase tracking-wide text-slate-700 dark:text-slate-200 truncate">
                      Suara Partai
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-white shrink-0">
                    {party.partyOnlyVotes.toLocaleString('id-ID')}
                  </span>
                </div>

                {/* Daftar Caleg */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1 bg-white dark:bg-slate-900">
                  {party.candidates.length === 0 ? (
                    <div className="p-2.5 sm:p-3.5 text-[10px] sm:text-[11px] text-slate-400 text-center italic">
                      Belum ada caleg terdaftar
                    </div>
                  ) : (
                    party.candidates.map((c) => (
                      <div
                        key={c.id}
                        className="px-2.5 sm:px-3 py-1 sm:py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="min-w-0 flex items-center gap-1 sm:gap-1.5">
                          <span className="font-mono font-bold text-slate-500 dark:text-slate-400 w-4 sm:w-5 shrink-0">
                            {c.nomorUrut}.
                          </span>
                          <span
                            className="font-semibold text-slate-800 dark:text-slate-100 truncate"
                            title={c.namaCaleg}
                          >
                            {c.namaCaleg}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200 shrink-0">
                          {c.totalVotes.toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Total & Atur Caleg */}
                <div className="px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-50/90 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center items-stretch justify-between gap-1.5 sm:gap-2 text-xs font-black">
                  <div>
                    <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 font-bold block leading-tight">
                      Total ({party.candidates.length} Caleg)
                    </span>
                    <span
                      className={`font-mono tabular-nums text-xs sm:text-sm ${
                        party.isNasdem
                          ? 'text-[#1A3282] dark:text-[#FFDD00]'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {party.totalVotes.toLocaleString('id-ID')}
                    </span>
                  </div>

                  {canManageMaster && (
                    <button
                      type="button"
                      onClick={() => openEditCandidates(party)}
                      className="inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-[#1A3282] text-white text-[9.5px] sm:text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      <Pencil className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      <span>Atur Caleg</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Atur Caleg per Partai & Dapil (Mobile-First) */}
      {editingParty && (
        <div className="animate-backdrop-fade fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="animate-modal-pop bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl w-full max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                    Atur Caleg #{editingParty.nomorUrut} {editingParty.singkatan}
                  </h4>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00] text-[10px] font-mono font-bold">
                    Terisi {candRows.filter((r) => r.namaCaleg.trim()).length}/{candRows.length}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
                  {dapil.namaDapil} · Ketik nama &amp; pilih L/P tiap nomor urut caleg.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingParty(null)}
                className="p-2 -mr-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 shrink-0">
                  Jumlah Kursi/Baris:
                </span>
                <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden h-10">
                  <button
                    type="button"
                    onClick={() => setBulkCount((c) => Math.max(1, c - 1))}
                    className="w-9 h-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="Kurangi jumlah baris"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={bulkCount || ''}
                    onChange={(e) => {
                      const d = e.target.value.replace(/[^0-9]/g, '');
                      setBulkCount(d ? Math.min(30, Math.max(1, parseInt(d, 10))) : 1);
                    }}
                    className="w-12 h-full border-x border-slate-200 dark:border-slate-700 bg-transparent text-base sm:text-xs font-mono font-bold text-center focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setBulkCount((c) => Math.min(30, c + 1))}
                    className="w-9 h-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="Tambah jumlah baris"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSetRowCount}
                  className="h-10 px-3.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-[#1A3282] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Atur {bulkCount} Baris
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCandRows((prev) => [
                      ...prev,
                      { nomorUrut: prev.length + 1, namaCaleg: '', jenisKelamin: 'L' },
                    ]);
                    window.setTimeout(() => {
                      candListRef.current?.scrollTo({
                        top: candListRef.current.scrollHeight,
                        behavior: 'smooth',
                      });
                    }, 50);
                  }}
                  className="h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris</span>
                </button>
              </div>
            </div>

            <div ref={candListRef} className="p-3 sm:p-4 overflow-y-auto flex-1 space-y-2.5">
              {candRows.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Tekan &ldquo;Atur {bulkCount} Baris&rdquo; atau &ldquo;Tambah Baris&rdquo; untuk mengisi daftar caleg.
                </div>
              ) : (
                candRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-col sm:flex-row sm:items-center gap-2"
                  >
                    {/* Baris Meta di Mobile (No. Urut + Toggle L/P + Hapus); di Desktop hanya No. Urut */}
                    <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-400 sm:hidden">No.</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={row.nomorUrut || ''}
                          onChange={(e) => {
                            const d = e.target.value.replace(/[^0-9]/g, '');
                            const val = d ? Math.max(1, parseInt(d, 10)) : 1;
                            setCandRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, nomorUrut: val } : r))
                            );
                          }}
                          className="w-14 h-9 sm:h-10 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-xs font-mono font-bold text-center"
                          title="Nomor Urut Caleg"
                        />
                      </div>

                      <div className="flex sm:hidden items-center gap-1.5">
                        <div className="inline-flex rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden h-9">
                          {(['L', 'P'] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() =>
                                setCandRows((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, jenisKelamin: g } : r))
                                )
                              }
                              className={`px-3 text-xs font-bold cursor-pointer transition-colors ${
                                row.jenisKelamin === g
                                  ? 'bg-[#1A3282] text-white'
                                  : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setCandRows((prev) => prev.filter((_, i) => i !== idx))}
                          className="w-9 h-9 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer flex items-center justify-center"
                          title="Hapus Baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Input Nama Lengkap Caleg (Full Width, 16px di Mobile agar nyaman & bebas zoom iOS) */}
                    <input
                      type="text"
                      value={row.namaCaleg}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCandRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, namaCaleg: val } : r))
                        );
                      }}
                      placeholder={`Nama Lengkap Caleg No. ${row.nomorUrut}`}
                      className="w-full sm:flex-1 h-11 sm:h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-xs font-medium text-slate-900 dark:text-white"
                    />

                    {/* Toggle L/P & Hapus khusus Desktop (sm:) */}
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                      <div className="inline-flex rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden h-10">
                        {(['L', 'P'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() =>
                              setCandRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, jenisKelamin: g } : r))
                              )
                            }
                            className={`px-3 text-xs font-bold cursor-pointer transition-colors ${
                              row.jenisKelamin === g
                                ? 'bg-[#1A3282] text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setCandRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="w-10 h-10 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer flex items-center justify-center"
                        title="Hapus Baris"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-4 py-3 sm:px-5 pb-safe-footer border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-3 sm:flex sm:justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditingParty(null)}
                className="h-11 sm:h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingCands}
                onClick={handleSaveCandidates}
                className="col-span-2 sm:col-auto h-11 sm:h-10 inline-flex items-center justify-center gap-1.5 px-5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingCands ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{savingCands ? 'Menyimpan...' : 'Simpan Daftar Caleg'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
