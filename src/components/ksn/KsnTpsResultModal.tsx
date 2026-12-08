import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Save,
  Search,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { compressImageFile, resolveImageUrl } from '../../utils/imageUtils';
import {
  ElectionLevel,
  KsnBallotResponse,
  KsnService,
} from '../../services/ksnService';

interface KsnTpsResultModalProps {
  tpsId: string | null;
  level: ElectionLevel;
  onClose: () => void;
  onSaved: () => void;
  showToast?: (msg: string) => void;
}

const DOC_TYPES = [
  { value: 'C_HASIL_PLANO', label: 'Foto C.Hasil / Plano' },
  { value: 'C_HASIL_SALINAN', label: 'Foto C.Hasil Salinan' },
  { value: 'BA_KEBERATAN', label: 'Berita Acara / Keberatan' },
  { value: 'SUASANA_TPS', label: 'Dokumentasi TPS' },
];

export const KsnTpsResultModal: React.FC<KsnTpsResultModalProps> = ({
  tpsId,
  level,
  onClose,
  onSaved,
  showToast,
}) => {
  const [ballot, setBallot] = useState<KsnBallotResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const [partyVotesMap, setPartyVotesMap] = useState<Record<string, number>>({});
  const [candVotesMap, setCandVotesMap] = useState<Record<string, number>>({});
  const [suaraTidakSah, setSuaraTidakSah] = useState<number>(0);
  const [penggunaHakPilih, setPenggunaHakPilih] = useState<number>(0);
  const [catatan, setCatatan] = useState<string>('');
  const [tweakReason, setTweakReason] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [docType, setDocType] = useState<string>('C_HASIL_PLANO');
  const [halamanKe, setHalamanKe] = useState<number>(1);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);

  // Mobile-friendly UX helpers (filter partai cepat, pencarian, collapse)
  const [showPhotoSection, setShowPhotoSection] = useState<boolean>(true);
  const [activePartyFilter, setActivePartyFilter] = useState<string>('ALL');
  const [partySearch, setPartySearch] = useState<string>('');
  const [collapsedParties, setCollapsedParties] = useState<Record<string, boolean>>({});

  const parseVoteInput = (raw: string): number => {
    const digits = raw.replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  };

  const loadBallot = useCallback(async () => {
    if (!tpsId) return;
    setLoading(true);
    setActivePartyFilter('ALL');
    setPartySearch('');
    try {
      const res = await KsnService.getTpsBallot(tpsId, level);
      setBallot(res);
      const pvMap: Record<string, number> = {};
      const cvMap: Record<string, number> = {};
      res.parties.forEach((p) => {
        pvMap[p.id] = p.partyVotes || 0;
        p.candidates.forEach((c) => {
          cvMap[c.id] = c.jumlahSuara || 0;
        });
      });
      setPartyVotesMap(pvMap);
      setCandVotesMap(cvMap);
      setSuaraTidakSah(res.submission?.suaraTidakSah || 0);
      setPenggunaHakPilih(res.submission?.penggunaHakPilih || 0);
      setCatatan(res.submission?.catatan || '');
      setTweakReason('');
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal memuat data TPS.');
    } finally {
      setLoading(false);
    }
  }, [tpsId, level, showToast]);

  useEffect(() => {
    loadBallot();
  }, [loadBallot]);

  const computedSuaraSah = useMemo(() => {
    if (!ballot) return 0;
    let total = 0;
    ballot.parties.forEach((p) => {
      total += Number(partyVotesMap[p.id] || 0);
      p.candidates.forEach((c) => {
        total += Number(candVotesMap[c.id] || 0);
      });
    });
    return total;
  }, [ballot, partyVotesMap, candVotesMap]);

  const filteredParties = useMemo(() => {
    if (!ballot) return [];
    const q = partySearch.trim().toLowerCase();
    return ballot.parties.filter((party) => {
      if (activePartyFilter !== 'ALL' && party.id !== activePartyFilter) {
        return false;
      }
      if (!q) return true;
      if (
        String(party.nomorUrut).includes(q) ||
        party.singkatan.toLowerCase().includes(q) ||
        party.namaPartai.toLowerCase().includes(q)
      ) {
        return true;
      }
      return party.candidates.some((c) => c.namaCaleg.toLowerCase().includes(q));
    });
  }, [ballot, activePartyFilter, partySearch]);

  if (!tpsId) return null;

  const totalBallotsUsed = computedSuaraSah + Number(suaraTidakSah || 0);
  const dptLimit = ballot?.tps.jumlahDpt || 0;
  const exceedsDpt = dptLimit > 0 && totalBallotsUsed > dptLimit;

  const handleSave = async (status: 'SUBMITTED' | 'VERIFIED') => {
    if (!ballot) return;
    setIsSaving(true);
    try {
      await KsnService.saveTpsBallot(ballot.tps.id, {
        level,
        dapilId: ballot.dapil?.id,
        penggunaHakPilih: penggunaHakPilih > 0 ? penggunaHakPilih : totalBallotsUsed,
        suaraSah: computedSuaraSah,
        suaraTidakSah: Math.max(0, Number(suaraTidakSah || 0)),
        catatan,
        status,
        tweakReason: tweakReason.trim() || undefined,
        partyVotes: ballot.parties.map((p) => ({
          partyId: p.id,
          jumlahSuara: Math.max(0, Number(partyVotesMap[p.id] || 0)),
        })),
        candidateVotes: ballot.parties.flatMap((p) =>
          p.candidates.map((c) => ({
            partyId: p.id,
            candidateId: c.id,
            jumlahSuara: Math.max(0, Number(candVotesMap[c.id] || 0)),
          }))
        ),
      });
      showToast?.(
        status === 'VERIFIED'
          ? `Hasil TPS ${ballot.tps.nomorTps} disimpan & diverifikasi.`
          : `Hasil akhir suara TPS ${ballot.tps.nomorTps} berhasil disimpan.`
      );
      onSaved();
      onClose();
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menyimpan hasil TPS.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadEvidence = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !ballot) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 1600, 1600, 0.85);
      await KsnService.uploadTpsPhoto(ballot.tps.id, {
        level,
        tipeDokumen: docType,
        halamanKe: halamanKe || 1,
        image: compressed,
      });
      showToast?.('Foto dokumentasi hasil akhir TPS berhasil diunggah.');
      setHalamanKe((prev) => prev + 1);
      await loadBallot();
      onSaved();
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal mengunggah foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    try {
      await KsnService.deleteTpsPhoto(photoId);
      showToast?.('Foto dihapus.');
      await loadBallot();
      onSaved();
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menghapus foto.');
    }
  };

  return (
    <div className="animate-backdrop-fade fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="animate-modal-pop bg-slate-50 dark:bg-slate-950 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl w-full max-w-5xl h-[95dvh] sm:h-auto sm:max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header Modal */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-[#1A3282] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[10.5px] sm:text-[11px] font-mono text-blue-200 uppercase">
              {level.replace('_', ' ')} {ballot?.dapil ? `· ${ballot.dapil.namaDapil}` : ''}
            </div>
            <h3 className="text-sm sm:text-base font-bold truncate">
              {ballot
                ? `TPS ${ballot.tps.nomorTps} — ${ballot.tps.dprt}, Kec. ${ballot.tps.dpc} (${ballot.tps.dpd})`
                : 'Memuat TPS...'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Bar Ringkasan Live Sticky di Bawah Header */}
        {ballot && (
          <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-2 py-2 text-center shrink-0">
            <div>
              <div className="text-[9.5px] sm:text-[10px] font-bold uppercase text-slate-400">
                Suara Sah
              </div>
              <div className="text-xs sm:text-sm font-mono font-black text-[#1A3282] dark:text-[#FFDD00]">
                {computedSuaraSah.toLocaleString('id-ID')}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] sm:text-[10px] font-bold uppercase text-slate-400">
                Tidak Sah
              </div>
              <div className="text-xs sm:text-sm font-mono font-black text-slate-800 dark:text-slate-200">
                {Number(suaraTidakSah || 0).toLocaleString('id-ID')}
              </div>
            </div>
            <div>
              <div className="text-[9.5px] sm:text-[10px] font-bold uppercase text-slate-400">
                Total / DPT
              </div>
              <div
                className={`text-xs sm:text-sm font-mono font-black ${
                  exceedsDpt ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'
                }`}
              >
                {totalBallotsUsed.toLocaleString('id-ID')} / {dptLimit.toLocaleString('id-ID')}
              </div>
            </div>
          </div>
        )}

        {/* Body Modal */}
        <div className="p-3 sm:p-5 overflow-y-auto flex-1 space-y-4 sm:space-y-5">
          {loading && !ballot ? (
            <div className="py-12 text-center space-y-2.5 ksn-view-enter">
              <Loader2 className="w-6 h-6 animate-spin text-[#1A3282] dark:text-[#FFDD00] mx-auto" />
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Memuat data TPS...
              </div>
            </div>
          ) : !ballot ? null : (
            <>
              {/* Bagian 1: Upload Foto Dokumentasi Hasil Akhir (Bisa Dilipat di Mobile) */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowPhotoSection((v) => !v)}
                  className="w-full px-3.5 py-3 sm:px-4 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Camera className="w-4 h-4 text-[#1A3282] dark:text-[#FFDD00] shrink-0" />
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      1. Upload Foto C.Hasil / Plano ({ballot.photos.length} Foto)
                    </h4>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 shrink-0">
                    <span className="hidden sm:inline">{showPhotoSection ? 'Tutup' : 'Buka'}</span>
                    {showPhotoSection ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {showPhotoSection && (
                  <div className="ksn-slide-down px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-6">
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">
                          Jenis Dokumen
                        </label>
                        <select
                          value={docType}
                          onChange={(e) => setDocType(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-xs font-semibold"
                        >
                          {DOC_TYPES.map((dt) => (
                            <option key={dt.value} value={dt.value}>
                              {dt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-3 sm:col-span-6 gap-2 items-end">
                        <div className="col-span-1">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1">
                            Halaman
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={halamanKe || ''}
                            onChange={(e) => setHalamanKe(Math.max(1, parseVoteInput(e.target.value)))}
                            className="w-full h-10 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-xs font-mono font-bold text-center"
                          />
                        </div>
                        <label className="col-span-2 h-10 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer">
                          {uploadingPhoto ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          <span>{uploadingPhoto ? 'Mengunggah...' : 'Foto / Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            disabled={uploadingPhoto}
                            onChange={handleUploadEvidence}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {ballot.photos.length === 0 ? (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 text-center text-xs text-slate-400">
                        Belum ada foto hasil akhir diunggah untuk TPS ini.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {ballot.photos.map((ph) => {
                          const resolvedPhoto = resolveImageUrl(ph.imageUrl);
                          return (
                            <div
                              key={ph.id}
                              className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950"
                            >
                              <div
                                onClick={() => setZoomPhotoUrl(resolvedPhoto)}
                                className="relative h-24 sm:h-28 bg-slate-200 dark:bg-slate-900 cursor-pointer group"
                              >
                                <img src={resolvedPhoto} alt={ph.tipeDokumen} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                                  <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100" />
                                </div>
                              </div>
                              <div className="p-2 flex items-center justify-between gap-1 text-[10px]">
                                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                                  Hal. {ph.halamanKe} ·{' '}
                                  {DOC_TYPES.find((d) => d.value === ph.tipeDokumen)?.label || ph.tipeDokumen}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePhoto(ph.id)}
                                  className="text-rose-500 p-1 hover:bg-rose-50 rounded cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bagian 2: Catat Angka Suara Semua Partai (dan Caleg) */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    2. Input Suara Partai &amp; Caleg (TPS {ballot.tps.nomorTps})
                  </h4>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={partySearch}
                      onChange={(e) => setPartySearch(e.target.value)}
                      placeholder="Cari partai atau nama caleg..."
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* Pil Pilihan Partai Cepat (Sangat Membantu di Mobile agar tidak scroll panjang) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setActivePartyFilter('ALL')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                      activePartyFilter === 'ALL'
                        ? 'bg-[#1A3282] text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Semua ({ballot.parties.length})
                  </button>
                  {ballot.parties.map((p) => {
                    const pSubtotal =
                      Number(partyVotesMap[p.id] || 0) +
                      p.candidates.reduce((acc, c) => acc + Number(candVotesMap[c.id] || 0), 0);
                    const isActive = activePartyFilter === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setActivePartyFilter(isActive ? 'ALL' : p.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#1A3282] text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="font-mono">#{p.nomorUrut}</span>
                        <span>{p.singkatan}</span>
                        {pSubtotal > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                              isActive
                                ? 'bg-white/20 text-[#FFDD00]'
                                : 'bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00]'
                            }`}
                          >
                            {pSubtotal}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {exceedsDpt && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Perhatian: Total suara ({totalBallotsUsed}) melebihi DPT TPS ({dptLimit}).
                    </span>
                  </div>
                )}

                {filteredParties.length === 0 ? (
                  <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                    Partai atau nama caleg tidak ditemukan.
                  </div>
                ) : (
                  <div
                    className={`grid gap-3 ${
                      activePartyFilter !== 'ALL' && filteredParties.length === 1
                        ? 'grid-cols-1 max-w-xl'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {filteredParties.map((party) => {
                      const pVote = Number(partyVotesMap[party.id] || 0);
                      const cSum = party.candidates.reduce(
                        (acc, c) => acc + Number(candVotesMap[c.id] || 0),
                        0
                      );
                      const pTotal = pVote + cSum;
                      const resolvedLogo = resolveImageUrl(party.logoUrl);
                      const isCollapsed = Boolean(collapsedParties[party.id]);

                      return (
                        <div
                          key={party.id}
                          className="rounded-xl bg-white dark:bg-slate-900 overflow-hidden flex flex-col shadow-2xs border border-slate-200/90 dark:border-slate-800"
                        >
                          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                                {party.nomorUrut}.
                              </span>
                              <div className="w-9 h-9 aspect-square rounded-none bg-white flex items-center justify-center overflow-hidden p-0.5 shrink-0">
                                {resolvedLogo ? (
                                  <img
                                    src={resolvedLogo}
                                    alt={party.singkatan}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <span className="w-full h-full rounded-none bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-[8px] font-black text-center px-0.5">
                                    {party.singkatan.slice(0, 5).toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="text-xs font-black text-slate-900 dark:text-white truncate block">
                                  {party.singkatan}
                                </span>
                                <span className="text-[10px] text-slate-400 truncate block sm:hidden">
                                  {party.candidates.length} Caleg
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-xs font-mono tabular-nums font-black text-[#1A3282] dark:text-[#FFDD00]">
                                {pTotal.toLocaleString('id-ID')}
                              </span>
                              {party.candidates.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedParties((prev) => ({
                                      ...prev,
                                      [party.id]: !prev[party.id],
                                    }))
                                  }
                                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  title={isCollapsed ? 'Tampilkan caleg' : 'Lipat daftar caleg'}
                                >
                                  {isCollapsed ? (
                                    <ChevronDown className="w-4 h-4" />
                                  ) : (
                                    <ChevronUp className="w-4 h-4" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                              Suara Partai
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              placeholder="0"
                              value={partyVotesMap[party.id] > 0 ? String(partyVotesMap[party.id]) : ''}
                              onChange={(e) =>
                                setPartyVotesMap((prev) => ({
                                  ...prev,
                                  [party.id]: parseVoteInput(e.target.value),
                                }))
                              }
                              className="w-24 sm:w-20 h-10 sm:h-8 px-2.5 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center sm:text-right font-mono font-bold text-base sm:text-xs"
                            />
                          </div>

                          {party.candidates.length > 0 && !isCollapsed && (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                              {party.candidates.map((c) => (
                                <div
                                  key={c.id}
                                  className="px-3.5 py-2 sm:py-1.5 flex items-center justify-between gap-2.5"
                                >
                                  <span className="text-xs sm:text-[11px] leading-snug text-slate-700 dark:text-slate-200 min-w-0">
                                    <strong className="font-mono text-slate-500 dark:text-slate-400 mr-1">
                                      {c.nomorUrut}.
                                    </strong>
                                    <span>{c.namaCaleg}</span>
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    placeholder="0"
                                    value={candVotesMap[c.id] > 0 ? String(candVotesMap[c.id]) : ''}
                                    onChange={(e) =>
                                      setCandVotesMap((prev) => ({
                                        ...prev,
                                        [c.id]: parseVoteInput(e.target.value),
                                      }))
                                    }
                                    className="w-24 sm:w-16 h-10 sm:h-7 px-2.5 sm:px-2 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center sm:text-right font-mono font-bold text-base sm:text-xs shrink-0"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ringkasan Akhir TPS */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Pengguna Hak Pilih
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={penggunaHakPilih > 0 ? String(penggunaHakPilih) : ''}
                    onChange={(e) => setPenggunaHakPilih(parseVoteInput(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold text-base sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Suara Tidak Sah
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={suaraTidakSah > 0 ? String(suaraTidakSah) : ''}
                    onChange={(e) => setSuaraTidakSah(parseVoteInput(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold text-base sm:text-xs"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Catatan TPS
                  </label>
                  <input
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Opsional..."
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-xs"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Alasan Koreksi / Tweak
                  </label>
                  <input
                    type="text"
                    value={tweakReason}
                    onChange={(e) => setTweakReason(e.target.value)}
                    placeholder="Jika mengubah angka..."
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-xs"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-3.5 py-3 sm:px-5 pb-safe-footer bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex h-10 items-center justify-center px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={isSaving || !ballot}
            onClick={() => handleSave('SUBMITTED')}
            className="h-11 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 sm:px-5 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Hasil TPS'}</span>
          </button>
          <button
            type="button"
            disabled={isSaving || !ballot}
            onClick={() => handleSave('VERIFIED')}
            className="h-11 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 sm:px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan & Verifikasi'}</span>
          </button>
        </div>
      </div>

      {zoomPhotoUrl && (
        <div
          onClick={() => setZoomPhotoUrl(null)}
          className="animate-backdrop-fade fixed inset-0 z-[60] bg-slate-950/90 flex items-center justify-center p-4 cursor-pointer"
        >
          <img src={zoomPhotoUrl} alt="Zoom Foto TPS" className="animate-modal-pop max-w-full max-h-[90vh] rounded-xl shadow-2xl" />
        </div>
      )}
    </div>
  );
};
