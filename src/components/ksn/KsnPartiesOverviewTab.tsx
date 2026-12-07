import React, { useCallback, useEffect, useState } from 'react';
import { Crop, ImagePlus, Plus, Settings, Trash2, X } from 'lucide-react';
import { compressImageFile, resolveImageUrl } from '../../utils/imageUtils';
import { ImageCropperModal, ImageCropResult } from '../ui/ImageCropperModal';
import {
  ElectionLevel,
  KsnPartyOverviewResponse,
  KsnService,
} from '../../services/ksnService';

interface KsnPartiesOverviewTabProps {
  eventId: string;
  canManageMaster: boolean;
  onReloadMaster: () => Promise<void>;
  refreshVersion?: number;
  showToast?: (msg: string) => void;
}

type LogoCropTarget =
  | { kind: 'existing'; partyId: string; partyName: string; source: File | string }
  | { kind: 'new'; source: File | string }
  | null;

const LEVEL_FILTERS: { id: 'ALL' | ElectionLevel; label: string }[] = [
  { id: 'ALL', label: 'Semua Tingkatan' },
  { id: 'DPR_RI', label: 'DPR RI' },
  { id: 'DPRD_PROV', label: 'DPRD Provinsi' },
  { id: 'DPRD_KABKOTA', label: 'DPRD Kab/Kota' },
];

export const KsnPartiesOverviewTab: React.FC<KsnPartiesOverviewTabProps> = ({
  eventId,
  canManageMaster,
  onReloadMaster,
  refreshVersion = 0,
  showToast,
}) => {
  const [levelFilter, setLevelFilter] = useState<'ALL' | ElectionLevel>('ALL');
  const [data, setData] = useState<KsnPartyOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [uploadingPartyId, setUploadingPartyId] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<LogoCropTarget>(null);
  const [openMenuPartyId, setOpenMenuPartyId] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuPartyId) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-ksn-party-menu]')) {
        setOpenMenuPartyId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openMenuPartyId]);

  // Add party panel
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [pNo, setPNo] = useState<number>(18);
  const [pNama, setPNama] = useState<string>('');
  const [pSingkatan, setPSingkatan] = useState<string>('');
  const [pWarna, setPWarna] = useState<string>('#1A3282');
  const [pNasdem, setPNasdem] = useState<boolean>(false);
  const [pLogo, setPLogo] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(false);

  const loadOverview = useCallback(async (silent = false) => {
    if (!eventId) {
      setData(null);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const res = await KsnService.getPartyOverview(eventId, levelFilter);
      setData(res);
      if (res.parties.length > 0) {
        const maxNo = Math.max(...res.parties.map((p) => p.nomorUrut));
        setPNo(maxNo + 1);
      }
    } catch (err: any) {
      if (!silent) showToast?.(err?.message || 'Gagal memuat ringkasan suara partai.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [eventId, levelFilter, showToast]);

  useEffect(() => {
    loadOverview(false);
  }, [loadOverview]);

  useEffect(() => {
    if (refreshVersion > 0) {
      loadOverview(true);
    }
  }, [refreshVersion, loadOverview]);

  const handleSelectExistingPartyLogo = (
    partyId: string,
    partyName: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropTarget({ kind: 'existing', partyId, partyName, source: file });
  };

  const handleConfirmLogoCrop = async (res: ImageCropResult) => {
    if (!cropTarget) return;
    const currentTarget = cropTarget;
    setCropTarget(null);

    if (currentTarget.kind === 'new') {
      setPLogo(res.croppedDataUrl);
      showToast?.('Pratinjau logo siap. Klik Simpan untuk menambahkan partai.');
      return;
    }

    setUploadingPartyId(currentTarget.partyId);
    try {
      await KsnService.updateParty(currentTarget.partyId, { logoUrl: res.croppedDataUrl });
      showToast?.(`Logo ${currentTarget.partyName} berhasil disimpan.`);
      await Promise.all([loadOverview(), onReloadMaster()]);
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menyimpan logo partai.');
    } finally {
      setUploadingPartyId(null);
    }
  };

  const handleSkipLogoCrop = async () => {
    if (!cropTarget) return;
    const currentTarget = cropTarget;
    setCropTarget(null);

    if (!(currentTarget.source instanceof File)) {
      return;
    }

    if (currentTarget.kind === 'new') {
      try {
        const compressed = await compressImageFile(currentTarget.source, 512, 512, 0.9, true);
        setPLogo(compressed);
        showToast?.('Logo siap. Klik Simpan untuk menambahkan partai.');
      } catch (err: any) {
        showToast?.(err?.message || 'Gagal memproses logo.');
      }
      return;
    }

    setUploadingPartyId(currentTarget.partyId);
    try {
      const compressed = await compressImageFile(currentTarget.source, 512, 512, 0.9, true);
      await KsnService.updateParty(currentTarget.partyId, { logoUrl: compressed });
      showToast?.(`Logo ${currentTarget.partyName} berhasil disimpan.`);
      await Promise.all([loadOverview(), onReloadMaster()]);
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal mengunggah logo partai.');
    } finally {
      setUploadingPartyId(null);
    }
  };

  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId || !pNama.trim()) return;
    setIsCreating(true);
    try {
      await KsnService.createParty({
        eventId,
        nomorUrut: pNo,
        namaPartai: pNama.trim(),
        singkatan: pSingkatan.trim() || pNama.trim(),
        warnaHex: pWarna,
        logoUrl: pLogo || undefined,
        isNasdem: pNasdem,
      });
      setPNama('');
      setPSingkatan('');
      setPLogo('');
      setPNasdem(false);
      setShowAddForm(false);
      showToast?.('Partai berhasil ditambahkan.');
      await Promise.all([loadOverview(), onReloadMaster()]);
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menambah partai.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteParty = async (partyId: string, name: string) => {
    if (!window.confirm(`Hapus partai "${name}" dari periode ini?`)) return;
    try {
      await KsnService.deleteParty(partyId);
      showToast?.('Partai dihapus.');
      await Promise.all([loadOverview(), onReloadMaster()]);
    } catch (err: any) {
      showToast?.(err?.message || 'Gagal menghapus partai.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Tingkatan & Tambah Partai */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {LEVEL_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLevelFilter(opt.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                levelFilter === opt.id
                  ? 'bg-[#1A3282] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {canManageMaster && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-[#1A3282] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showAddForm ? 'Tutup Form' : 'Tambah Partai'}</span>
          </button>
        )}
      </div>

      {/* Form Tambah Partai Ringkas */}
      {showAddForm && canManageMaster && (
        <form
          onSubmit={handleCreateParty}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-[#1A3282]/30 shadow-xs space-y-3"
        >
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            Tambah Partai Baru ke Surat Suara
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs items-center">
            <input
              type="number"
              min={1}
              value={pNo}
              onChange={(e) => setPNo(Math.max(1, parseInt(e.target.value || '1', 10) || 1))}
              placeholder="No. Urut"
              required
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold"
            />
            <input
              type="text"
              value={pNama}
              onChange={(e) => setPNama(e.target.value)}
              placeholder="Nama Resmi Partai *"
              required
              className="lg:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={pSingkatan}
              onChange={(e) => setPSingkatan(e.target.value)}
              placeholder="Singkatan (mis. NasDem)"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={pWarna}
                onChange={(e) => setPWarna(e.target.value)}
                className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                title="Warna Partai"
              />
              {pLogo && (
                <button
                  type="button"
                  onClick={() => setCropTarget({ kind: 'new', source: pLogo })}
                  className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1 shrink-0 cursor-pointer hover:border-[#1A3282]"
                  title="Klik untuk edit/potong ulang logo"
                >
                  <img src={pLogo} alt="Preview Logo" className="w-full h-full object-contain" />
                </button>
              )}
              <label className="flex-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-[#1A3282] text-[11px] font-bold text-center cursor-pointer truncate transition-colors">
                {pLogo ? 'Ganti Logo' : 'Pilih & Crop Logo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) setCropTarget({ kind: 'new', source: f });
                  }}
                />
              </label>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={pNasdem}
                  onChange={(e) => setPNasdem(e.target.checked)}
                />
                <span>NasDem</span>
              </label>
              <button
                type="submit"
                disabled={isCreating}
                className="flex-1 px-3 py-2 rounded-xl bg-[#1A3282] hover:bg-[#21409A] text-white font-bold cursor-pointer disabled:opacity-60 transition-colors"
              >
                {isCreating ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 3 KPI Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Partai Terdata
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {data?.totalParties ?? 0}{' '}
            <span className="text-sm font-semibold text-slate-500 font-sans">Partai</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {data?.totalTps ?? 0} TPS terdata · {data?.submittedBallots ?? 0} laporan masuk
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Suara Seluruh Partai
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {(data?.totalVotesAllParties ?? 0).toLocaleString('id-ID')}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Akumulasi Suara Partai + Suara Caleg semua partai
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#1A3282] to-[#132561] text-white border border-[#1A3282] shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
            Total Suara NasDem
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[#FFDD00] mt-1">
            {(data?.nasdemTotalVotes ?? 0).toLocaleString('id-ID')}
          </div>
          <div className="text-xs text-blue-100/90 mt-1">
            {data && data.totalVotesAllParties > 0
              ? `${((data.nasdemTotalVotes / data.totalVotesAllParties) * 100).toFixed(1)}% dari seluruh suara`
              : 'Total keseluruhan suara Partai NasDem'}
          </div>
        </div>
      </div>

      {/* Grid Kotak Per Partai + Preview & Crop Logo */}
      {loading && !data ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center text-xs text-slate-500">
          Memuat daftar partai &amp; total suara...
        </div>
      ) : !data || data.parties.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center text-xs text-slate-500">
          Belum ada data partai pada periode ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.parties.map((party) => {
            const isUploadingThis = uploadingPartyId === party.id;
            const resolvedLogo = resolveImageUrl(party.logoUrl);

            return (
              <div
                key={party.id}
                className={`relative rounded-2xl bg-white dark:bg-slate-900 flex flex-col shadow-2xs transition-all ${
                  party.isNasdem
                    ? 'border-2 border-[#1A3282] dark:border-[#FFDD00]/80 ring-2 ring-[#1A3282]/10'
                    : 'border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {canManageMaster && (
                  <input
                    id={`ksn-party-logo-${party.id}`}
                    type="file"
                    accept="image/*"
                    disabled={isUploadingThis}
                    onChange={(e) =>
                      handleSelectExistingPartyLogo(party.id, party.singkatan, e)
                    }
                    className="hidden"
                  />
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  {/* Baris Atas: Nomor Urut & Badge di Kiri, Menu Setting di Kanan */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black font-mono tabular-nums text-slate-900 dark:text-white">
                        No. {party.nomorUrut}
                      </span>
                      {party.isNasdem && (
                        <span className="px-2 py-0.5 rounded-md bg-[#1A3282] text-[#FFDD00] text-[10px] font-extrabold uppercase">
                          NasDem
                        </span>
                      )}
                    </div>

                    {canManageMaster && (
                      <div className="relative shrink-0" data-ksn-party-menu>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuPartyId((prev) =>
                              prev === party.id ? null : party.id
                            )
                          }
                          className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            openMenuPartyId === party.id
                              ? 'bg-slate-100 dark:bg-slate-800 text-[#1A3282] dark:text-[#FFDD00]'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                          title="Pengaturan Logo & Partai"
                        >
                          <Settings className="w-4 h-4" />
                        </button>

                        {openMenuPartyId === party.id && (
                          <div className="absolute right-0 top-9 z-20 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuPartyId(null);
                                document
                                  .getElementById(`ksn-party-logo-${party.id}`)
                                  ?.click();
                              }}
                              className="w-full px-3 py-2 text-left flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ImagePlus className="w-3.5 h-3.5 text-[#1A3282] dark:text-[#FFDD00]" />
                              <span>{resolvedLogo ? 'Ganti Logo' : 'Upload Logo'}</span>
                            </button>

                            {resolvedLogo && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuPartyId(null);
                                  setCropTarget({
                                    kind: 'existing',
                                    partyId: party.id,
                                    partyName: party.singkatan,
                                    source: party.logoUrl || resolvedLogo,
                                  });
                                }}
                                className="w-full px-3 py-2 text-left flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Crop className="w-3.5 h-3.5 text-slate-500" />
                                <span>Crop / Potong Logo</span>
                              </button>
                            )}

                            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuPartyId(null);
                                handleDeleteParty(party.id, party.singkatan);
                              }}
                              className="w-full px-3 py-2 text-left flex items-center gap-2 font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus Partai</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Logo Besar di Tengah Atas + Nama Partai */}
                  <div className="flex flex-col items-center text-center gap-3">
                    <div
                      onClick={() => {
                        if (canManageMaster && resolvedLogo) {
                          setCropTarget({
                            kind: 'existing',
                            partyId: party.id,
                            partyName: party.singkatan,
                            source: party.logoUrl || resolvedLogo,
                          });
                        }
                      }}
                      title={
                        canManageMaster && resolvedLogo
                          ? 'Klik untuk pratinjau / potong ulang logo'
                          : party.singkatan
                      }
                      className={`w-28 h-28 sm:w-32 sm:h-32 mx-auto aspect-square rounded-2xl border border-slate-200 dark:border-slate-700 bg-white flex items-center justify-center overflow-hidden p-2.5 shadow-xs relative group ${
                        canManageMaster && resolvedLogo ? 'cursor-pointer hover:border-[#1A3282]' : ''
                      }`}
                    >
                      {resolvedLogo ? (
                        <>
                          <img
                            src={resolvedLogo}
                            alt={party.singkatan}
                            className="w-full h-full object-contain"
                          />
                          {canManageMaster && (
                            <span className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <Crop className="w-5 h-5 text-white" />
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="w-full h-full rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-lg font-black text-center px-2">
                          {party.singkatan.slice(0, 6).toUpperCase()}
                        </span>
                      )}
                    </div>

                    {isUploadingThis && (
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-blue-300 text-[11px] font-bold">
                        Menyimpan logo...
                      </span>
                    )}

                    <div className="min-w-0 w-full">
                      <div className="text-base font-black text-slate-900 dark:text-white truncate">
                        {party.singkatan}
                      </div>
                      <div
                        className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug mt-0.5"
                        title={party.namaPartai}
                      >
                        {party.namaPartai}
                      </div>
                    </div>
                  </div>

                  {/* Angka Keseluruhan Suara Partai (Di Tengah) */}
                  <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-col items-center text-center">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Total Suara
                    </div>
                    <div
                      className={`text-3xl font-black font-mono tabular-nums leading-tight mt-0.5 ${
                        party.isNasdem
                          ? 'text-[#1A3282] dark:text-[#FFDD00]'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {party.totalVotes.toLocaleString('id-ID')}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1">
                      Partai: {party.partyOnlyVotes.toLocaleString('id-ID')} · Caleg:{' '}
                      {party.candidateVotes.toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Pratinjau & Crop Logo Sebelum Disimpan */}
      <ImageCropperModal
        isOpen={Boolean(cropTarget)}
        imageSource={cropTarget?.source || null}
        mode="logo"
        title={
          cropTarget?.kind === 'existing'
            ? `Pratinjau & Potong Logo ${cropTarget.partyName}`
            : 'Pratinjau & Potong Logo Partai'
        }
        primaryButtonText={
          cropTarget?.kind === 'existing' ? 'Simpan Logo Partai' : 'Gunakan Logo Ini'
        }
        showSkipCropButton={cropTarget?.source instanceof File}
        onConfirmCrop={handleConfirmLogoCrop}
        onSkipCrop={handleSkipLogoCrop}
        onCancel={() => setCropTarget(null)}
      />
    </div>
  );
};
