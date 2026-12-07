import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Save,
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

  const loadBallot = useCallback(async () => {
    if (!tpsId) return;
    setLoading(true);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header Modal */}
        <div className="px-4 py-3.5 sm:px-5 bg-[#1A3282] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-blue-200 uppercase">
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
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Modal */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-5">
          {loading && !ballot ? (
            <div className="py-10 text-center text-xs text-slate-500">Memuat data TPS...</div>
          ) : !ballot ? null : (
            <>
              {/* Bagian 1: Upload Foto Dokumentasi Hasil Akhir */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#1A3282] dark:text-[#FFDD00]" />
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      1. Upload Foto Hasil Akhir TPS (C.Hasil / Plano)
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                    >
                      {DOC_TYPES.map((dt) => (
                        <option key={dt.value} value={dt.value}>
                          {dt.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={halamanKe}
                      onChange={(e) =>
                        setHalamanKe(Math.max(1, parseInt(e.target.value || '1', 10) || 1))
                      }
                      className="w-16 px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-center"
                      title="Halaman Ke"
                    />
                    <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer">
                      <Upload className="w-4 h-4" />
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
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 text-center text-xs text-slate-400">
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
                            className="relative h-28 bg-slate-200 dark:bg-slate-900 cursor-pointer group"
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

              {/* Bagian 2: Catat Angka Suara Semua Partai (dan Caleg) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    2. Catat Hasil Akhir Angka Suara Semua Partai (TPS {ballot.tps.nomorTps})
                  </h4>
                  <div className="text-xs font-mono font-bold text-[#1A3282] dark:text-[#FFDD00]">
                    Total Suara Sah: {computedSuaraSah.toLocaleString('id-ID')} · DPT: {dptLimit}
                  </div>
                </div>

                {exceedsDpt && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Perhatian: Total suara ({totalBallotsUsed}) melebihi DPT TPS ({dptLimit}).
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ballot.parties.map((party) => {
                    const pVote = Number(partyVotesMap[party.id] || 0);
                    const cSum = party.candidates.reduce(
                      (acc, c) => acc + Number(candVotesMap[c.id] || 0),
                      0
                    );
                    const pTotal = pVote + cSum;
                    const resolvedLogo = resolveImageUrl(party.logoUrl);

                    return (
                      <div
                        key={party.id}
                        className={`rounded-xl bg-white dark:bg-slate-900 overflow-hidden flex flex-col shadow-2xs ${
                          party.isNasdem
                            ? 'border-2 border-[#1A3282] dark:border-[#FFDD00]'
                            : 'border border-slate-200/90 dark:border-slate-800'
                        }`}
                      >
                        <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                              {party.nomorUrut}.
                            </span>
                            <div className="w-9 h-9 aspect-square rounded-lg border border-slate-200 dark:border-slate-700 bg-white flex items-center justify-center overflow-hidden p-1 shrink-0">
                              {resolvedLogo ? (
                                <img
                                  src={resolvedLogo}
                                  alt={party.singkatan}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <span className="w-full h-full rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-[8px] font-black text-center px-0.5">
                                  {party.singkatan.slice(0, 5).toUpperCase()}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                              {party.singkatan}
                            </span>
                          </div>
                          <span className="text-xs font-mono tabular-nums font-black text-[#1A3282] dark:text-[#FFDD00]">
                            {pTotal}
                          </span>
                        </div>

                        <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            Suara Partai
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={partyVotesMap[party.id] ?? 0}
                            onChange={(e) =>
                              setPartyVotesMap((prev) => ({
                                ...prev,
                                [party.id]: Math.max(0, parseInt(e.target.value || '0', 10) || 0),
                              }))
                            }
                            className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-mono font-bold text-xs"
                          />
                        </div>

                        {party.candidates.length > 0 && (
                          <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {party.candidates.map((c) => (
                              <div
                                key={c.id}
                                className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="truncate text-slate-700 dark:text-slate-300">
                                  <strong className="font-mono">{c.nomorUrut}.</strong> {c.namaCaleg}
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  value={candVotesMap[c.id] ?? 0}
                                  onChange={(e) =>
                                    setCandVotesMap((prev) => ({
                                      ...prev,
                                      [c.id]: Math.max(0, parseInt(e.target.value || '0', 10) || 0),
                                    }))
                                  }
                                  className="w-16 px-2 py-0.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-mono font-bold text-xs shrink-0"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ringkasan Akhir TPS */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Pengguna Hak Pilih
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={penggunaHakPilih}
                    onChange={(e) =>
                      setPenggunaHakPilih(Math.max(0, parseInt(e.target.value || '0', 10) || 0))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Suara Tidak Sah
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={suaraTidakSah}
                    onChange={(e) =>
                      setSuaraTidakSah(Math.max(0, parseInt(e.target.value || '0', 10) || 0))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Catatan TPS
                  </label>
                  <input
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Opsional..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Alasan Koreksi / Tweak
                  </label>
                  <input
                    type="text"
                    value={tweakReason}
                    onChange={(e) => setTweakReason(e.target.value)}
                    placeholder="Jika mengubah angka..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 sm:px-5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={isSaving || !ballot}
            onClick={() => handleSave('SUBMITTED')}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Hasil TPS'}</span>
          </button>
          <button
            type="button"
            disabled={isSaving || !ballot}
            onClick={() => handleSave('VERIFIED')}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Simpan &amp; Verifikasi</span>
          </button>
        </div>
      </div>

      {zoomPhotoUrl && (
        <div
          onClick={() => setZoomPhotoUrl(null)}
          className="fixed inset-0 z-[60] bg-slate-950/90 flex items-center justify-center p-4 cursor-pointer"
        >
          <img src={zoomPhotoUrl} alt="Zoom Foto TPS" className="max-w-full max-h-[90vh] rounded-xl shadow-2xl" />
        </div>
      )}
    </div>
  );
};
