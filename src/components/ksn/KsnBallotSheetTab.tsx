import React, { useEffect, useMemo, useState } from 'react';
import { Building2, ChevronRight, Home, MapPin } from 'lucide-react';
import { SULUT_REGIONS } from '../../data/sulutRegions';
import { ElectionLevel, KsnDapil } from '../../services/ksnService';
import { KsnDapilBallotSheetView } from './KsnDapilBallotSheetView';

interface KsnBallotSheetTabProps {
  eventId: string;
  eventYear?: number;
  dapils: KsnDapil[];
  canManageMaster: boolean;
  refreshVersion?: number;
  showToast?: (msg: string) => void;
}

const normalizeRegionName = (val: string): string =>
  val
    .toLowerCase()
    .replace(/^(kabupaten|kab\.|kab|kota)\s+/i, '')
    .replace(/\bkep\.\b/gi, 'kepulauan')
    .replace(/[^a-z0-9]/g, '')
    .trim();

const LEVEL_TABS: { id: ElectionLevel; label: string }[] = [
  { id: 'DPR_RI', label: 'Kertas Suara DPR RI' },
  { id: 'DPRD_PROV', label: 'Kertas Suara DPRD Provinsi' },
  { id: 'DPRD_KABKOTA', label: 'Kertas Suara DPRD Kab / Kota' },
];

export const KsnBallotSheetTab: React.FC<KsnBallotSheetTabProps> = ({
  eventId,
  eventYear = 2024,
  dapils,
  canManageMaster,
  refreshVersion = 0,
  showToast,
}) => {
  const [level, setLevel] = useState<ElectionLevel>('DPR_RI');
  const [selectedKabKota, setSelectedKabKota] = useState<string>('');
  const [selectedKabDapilId, setSelectedKabDapilId] = useState<string>('');
  const [selectedProvDapilId, setSelectedProvDapilId] = useState<string>('');

  const provDapils = useMemo(
    () => dapils.filter((d) => d.level === 'DPRD_PROV'),
    [dapils]
  );

  const kabKotaCards = useMemo(() => {
    return SULUT_REGIONS.map((region) => {
      const target = normalizeRegionName(region.name);
      const regionDapils = dapils.filter(
        (d) =>
          d.level === 'DPRD_KABKOTA' &&
          (normalizeRegionName(d.dpdInduk) === target ||
            d.areas.some((a) => normalizeRegionName(a.dpd) === target))
      );
      const totalKursi = regionDapils.reduce((acc, d) => acc + (d.kuotaKursi || 0), 0);
      return {
        name: region.name,
        type: region.type,
        dapils: regionDapils,
        totalKursi,
      };
    });
  }, [dapils]);

  const kabKotaDapils = useMemo(() => {
    if (!selectedKabKota) return [];
    const target = normalizeRegionName(selectedKabKota);
    return dapils.filter(
      (d) =>
        d.level === 'DPRD_KABKOTA' &&
        (normalizeRegionName(d.dpdInduk) === target ||
          d.areas.some((a) => normalizeRegionName(a.dpd) === target))
    );
  }, [dapils, selectedKabKota]);

  useEffect(() => {
    if (level === 'DPRD_PROV') {
      if (provDapils.length > 0 && !provDapils.some((d) => d.id === selectedProvDapilId)) {
        setSelectedProvDapilId(provDapils[0].id);
      }
    }
  }, [level, provDapils, selectedProvDapilId]);

  useEffect(() => {
    if (level === 'DPRD_KABKOTA') {
      if (kabKotaDapils.length > 0 && !kabKotaDapils.some((d) => d.id === selectedKabDapilId)) {
        setSelectedKabDapilId(kabKotaDapils[0].id);
      } else if (kabKotaDapils.length === 0) {
        setSelectedKabDapilId('');
      }
    }
  }, [level, kabKotaDapils, selectedKabDapilId]);

  const activeDapil = useMemo<KsnDapil | null>(() => {
    if (level === 'DPR_RI') {
      return dapils.find((d) => d.level === 'DPR_RI') || null;
    }
    if (level === 'DPRD_PROV') {
      return provDapils.find((d) => d.id === selectedProvDapilId) || provDapils[0] || null;
    }
    if (!selectedKabKota) return null;
    return kabKotaDapils.find((d) => d.id === selectedKabDapilId) || kabKotaDapils[0] || null;
  }, [level, dapils, provDapils, selectedProvDapilId, selectedKabKota, kabKotaDapils, selectedKabDapilId]);

  return (
    <div className="space-y-4">
      {/* Pilihan Tingkatan Kertas Suara + Pemilih Wilayah Kab/Kota & Dapil */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex flex-wrap gap-2">
          {LEVEL_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setLevel(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                level === t.id
                  ? 'bg-[#1A3282] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* DPRD PROVINSI: Grid 6 Dapil Provinsi beserta cakupan Kab/Kota */}
        {level === 'DPRD_PROV' && provDapils.length > 0 && (
          <div key="prov-selector" className="ksn-view-enter pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Pilih Dapil Kertas Suara DPRD Provinsi Sulawesi Utara:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
              {provDapils.map((d) => {
                const isSelected = activeDapil?.id === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedProvDapilId(d.id)}
                    className={`ksn-card-trigger p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-[#1A3282] text-white border-[#1A3282] shadow-xs'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-900 dark:text-white'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
                      <span className="text-[11px] sm:text-xs font-black leading-tight">{d.namaDapil}</span>
                      <span
                        className={`text-[9px] sm:text-[10px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded-full self-start sm:self-auto ${
                          isSelected
                            ? 'bg-white/20 text-[#FFDD00]'
                            : 'bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00]'
                        }`}
                      >
                        {d.kuotaKursi} Kursi
                      </span>
                    </div>
                    <div
                      className={`text-[10px] sm:text-[11px] line-clamp-2 leading-snug ${
                        isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {d.areas.map((a) => a.dpd.replace(/^(Kabupaten|Kota)\s+/i, '')).join(', ')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* DPRD KAB/KOTA: Grid 15 Kabupaten/Kota -> Grid Dapil Kertas Suara di Kabupaten Tersebut */}
        {level === 'DPRD_KABKOTA' && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            {!selectedKabKota ? (
              <div key="kab-list" className="ksn-view-enter space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Pilih Kabupaten / Kota untuk Melihat Kertas Suara DPRD Kab/Kota:
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    15 Kab/Kota · 60 Kertas Suara Dapil
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2 sm:gap-3">
                  {kabKotaCards.map((card) => (
                    <button
                      key={card.name}
                      type="button"
                      onClick={() => {
                        setSelectedKabKota(card.name);
                        setSelectedKabDapilId(card.dapils[0]?.id || '');
                      }}
                      className="ksn-card-trigger p-2.5 sm:p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 hover:bg-white dark:hover:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-2xs hover:shadow-xs text-left cursor-pointer flex flex-col justify-between gap-2 sm:gap-2.5 group"
                    >
                      <div>
                        <div className="flex items-start gap-2">
                          <span className="hidden sm:flex w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950 text-[#1A3282] dark:text-[#FFDD00] items-center justify-center shrink-0 mt-0.5">
                            <Building2 className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-xs font-black text-slate-900 dark:text-white group-hover:text-[#1A3282] dark:group-hover:text-[#FFDD00] leading-tight line-clamp-2">
                              {card.name}
                            </div>
                            <div className="text-[9.5px] sm:text-[10.5px] font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-0.5 leading-tight">
                              {card.dapils.length} Kertas Suara · {card.totalKursi} Kursi
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-1.5 sm:pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[10px] sm:text-[11px]">
                        <span className="hidden sm:inline text-slate-400 truncate max-w-[120px]">
                          {card.dapils.length > 0 ? `Dapil 1 – ${card.dapils.length}` : '-'}
                        </span>
                        <span className="font-bold text-[#1A3282] dark:text-blue-400 shrink-0 ml-auto sm:ml-0">
                          Buka &raquo;
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div key={`kab-${selectedKabKota}`} className="ksn-view-enter space-y-3">
                {/* Breadcrumb & Quick Switch Kab/Kota */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedKabKota('');
                        setSelectedKabDapilId('');
                      }}
                      className="inline-flex items-center gap-1 font-bold text-[#1A3282] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>15 Kabupaten / Kota</span>
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-black text-slate-900 dark:text-white">
                      {selectedKabKota} ({kabKotaDapils.length} Kertas Suara Dapil)
                    </span>
                  </div>

                  <select
                    value={selectedKabKota}
                    onChange={(e) => {
                      setSelectedKabKota(e.target.value);
                      setSelectedKabDapilId('');
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    {SULUT_REGIONS.map((r) => (
                      <option key={r.name} value={r.name}>
                        Ganti Daerah: {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Grid Kertas Suara / Dapil Milik Kabupaten/Kota Terpilih */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                  {kabKotaDapils.map((d) => {
                    const isSelected = activeDapil?.id === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedKabDapilId(d.id)}
                        className={`ksn-card-trigger p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                            : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-900 dark:text-white'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
                          <span className="text-[11px] sm:text-xs font-black leading-tight">{d.namaDapil}</span>
                          <span
                            className={`text-[9px] sm:text-[10px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded-full self-start sm:self-auto ${
                              isSelected
                                ? 'bg-white/20 text-white'
                                : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {d.kuotaKursi} Kursi
                          </span>
                        </div>
                        <div
                          className={`text-[10px] sm:text-[11px] line-clamp-2 leading-snug ${
                            isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <MapPin className="w-3 h-3 hidden sm:inline mr-1" />
                          Kec. {d.areas.map((a) => a.dpc).join(', ')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lembar Kertas Suara */}
      {level === 'DPRD_KABKOTA' && !selectedKabKota ? null : (
        <KsnDapilBallotSheetView
          eventId={eventId}
          eventYear={eventYear}
          dapil={activeDapil}
          canManageMaster={canManageMaster}
          refreshVersion={refreshVersion}
          showToast={showToast}
        />
      )}
    </div>
  );
};
