import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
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
      <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center text-xs text-slate-500">
        Memuat kertas suara {dapil.namaDapil}...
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
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-sm">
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
            <span>TPS Terinput:</span>
            <strong className="font-mono tabular-nums text-[#1A3282] dark:text-[#FFDD00]">
              {sheet.submittedTps} / {sheet.totalTps.toLocaleString('id-ID')}
            </strong>
          </div>
        </div>

        {/* Grid 3 Kolom Surat Suara dengan Logo Besar di Tengah Atas */}
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50/50 dark:bg-slate-950/40">
          {sheet.parties.map((party) => {
            const resolvedLogo = resolveImageUrl(party.logoUrl);

            return (
              <div
                key={party.id}
                className={`rounded-xl bg-white dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xs transition-all ${
                  party.isNasdem
                    ? 'border-2 border-[#1A3282] dark:border-[#FFDD00]/85 ring-2 ring-[#1A3282]/15'
                    : 'border border-slate-300/90 dark:border-slate-700/90'
                }`}
              >
                {/* Header Kotak Partai: Nomor Urut di Kiri Atas, Logo Besar di Tengah Atas, Nama Resmi Partai di Bawah Logo */}
                <div className="relative px-4 pt-4 pb-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-col items-center text-center gap-2.5">
                  <span className="absolute top-3 left-3 w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
                    {party.nomorUrut}
                  </span>

                  <div className="w-20 h-20 sm:w-24 sm:h-24 aspect-square rounded-xl border border-slate-200 dark:border-slate-700 bg-white flex items-center justify-center overflow-hidden p-2 shadow-xs shrink-0">
                    {resolvedLogo ? (
                      <img
                        src={resolvedLogo}
                        alt={party.singkatan}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="w-full h-full rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-sm font-black text-center leading-tight px-1">
                        {party.singkatan.slice(0, 6).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="w-full min-w-0">
                    <div className="text-xs font-extrabold uppercase leading-snug text-slate-900 dark:text-white line-clamp-2">
                      {party.namaPartai}
                    </div>
                  </div>
                </div>

                {/* Baris Suara Partai */}
                <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-bold">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {resolvedLogo ? (
                      <img
                        src={resolvedLogo}
                        alt=""
                        className="w-4 h-4 rounded-xs object-contain bg-white border border-slate-200 p-[1px] shrink-0"
                      />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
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
                    <div className="p-3.5 text-[11px] text-slate-400 text-center italic">
                      Belum ada caleg terdaftar
                    </div>
                  ) : (
                    party.candidates.map((c) => (
                      <div
                        key={c.id}
                        className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="min-w-0 flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-500 dark:text-slate-400 w-5 shrink-0">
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
                <div className="px-3 py-2.5 bg-slate-50/90 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs font-black">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                      Total ({party.candidates.length} Caleg)
                    </span>
                    <span
                      className={`font-mono tabular-nums text-sm ${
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
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-[#1A3282] text-white text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Atur Caleg</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Atur Caleg per Partai & Dapil */}
      {editingParty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Atur Caleg #{editingParty.nomorUrut} {editingParty.singkatan} — {dapil.namaDapil}
                </h4>
                <p className="text-xs text-slate-500">
                  Tentukan berapa orang yang mencalonkan serta nama tiap caleg pada Dapil ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingParty(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">Jumlah Caleg:</span>
              <input
                type="number"
                min={1}
                max={30}
                value={bulkCount}
                onChange={(e) => setBulkCount(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
                className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center"
              />
              <button
                type="button"
                onClick={handleSetRowCount}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-bold cursor-pointer"
              >
                Atur {bulkCount} Baris
              </button>
              <button
                type="button"
                onClick={() =>
                  setCandRows((prev) => [
                    ...prev,
                    { nomorUrut: prev.length + 1, namaCaleg: '', jenisKelamin: 'L' },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah 1 Baris</span>
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2">
              {candRows.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  Klik &ldquo;Atur {bulkCount} Baris&rdquo; atau &ldquo;Tambah 1 Baris&rdquo; untuk mengisi daftar caleg.
                </div>
              ) : (
                candRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                    <input
                      type="number"
                      min={1}
                      value={row.nomorUrut}
                      onChange={(e) => {
                        const val = parseInt(e.target.value || '1', 10) || 1;
                        setCandRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, nomorUrut: val } : r))
                        );
                      }}
                      className="col-span-2 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold text-center"
                    />
                    <input
                      type="text"
                      value={row.namaCaleg}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCandRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, namaCaleg: val } : r))
                        );
                      }}
                      placeholder={`Nama Caleg No. ${row.nomorUrut}`}
                      className="col-span-7 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <select
                      value={row.jenisKelamin}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCandRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, jenisKelamin: val } : r))
                        );
                      }}
                      className="col-span-2 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="L">L</option>
                      <option value="P">P</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setCandRows((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 p-2 text-rose-500 hover:bg-rose-50 rounded-xl cursor-pointer flex justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingParty(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingCands}
                onClick={handleSaveCandidates}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingCands ? 'Menyimpan...' : 'Simpan Daftar Caleg'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
