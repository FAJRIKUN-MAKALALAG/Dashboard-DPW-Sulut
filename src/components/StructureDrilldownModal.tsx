import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Member, UserSession } from '../types';
import { LEVEL_PARTY_ROLES, PARTY_ROLES } from '../data/sulutRegions';
import {
  isDpdMatch,
  getMemberSubOrgCategory,
  getDpdPimpinanCompliance,
} from '../utils/structureReadinessUtils';
import { sortMembersByHierarchy } from '../utils/jobMatchingUtils';
import { isDpdScopedRole } from '../utils/permissionUtils';
import { X } from 'lucide-react';
import { DrilldownFilterBar } from './structure-drilldown/DrilldownFilterBar';
import { DpdVacantSlotsTable } from './structure-drilldown/DpdVacantSlotsTable';
import {
  DrilldownMembersTable,
  DrilldownPaginationBar,
} from './structure-drilldown/DrilldownMembersTable';

interface StructureDrilldownModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  session: UserSession;
  initialFilter?: {
    level?: 'ALL' | 'DPW' | 'DPD' | 'DPC' | 'DPRt';
    dpd?: string;
  };
  onSelectMember?: (member: Member) => void;
  onOpenTerritorialMatrix?: (dpd?: string, dpc?: string, level?: 'DPW' | 'DPD' | 'DPC' | 'DPRt') => void;
}

export const StructureDrilldownModal: React.FC<StructureDrilldownModalProps> = ({
  isOpen,
  onClose,
  members,
  session,
  initialFilter,
  onOpenTerritorialMatrix,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<'ALL' | 'DPW' | 'DPD' | 'DPC' | 'DPRt'>(
    initialFilter?.level || 'ALL'
  );
  const [selectedDpd, setSelectedDpd] = useState<string>(
    initialFilter?.dpd || (session.role !== 'SUPER_ADMIN' ? session.dpdAccess : 'ALL')
  );
  const [selectedSubOrg, setSelectedSubOrg] = useState<'ALL' | 'PIMPINAN' | 'PERTIMBANGAN' | 'PAKAR'>('ALL');
  const [selectedJabatan, setSelectedJabatan] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showVacantOnly, setShowVacantOnly] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedLevel(initialFilter?.level || 'ALL');
      setSelectedDpd(
        initialFilter?.dpd || (session.role !== 'SUPER_ADMIN' ? session.dpdAccess : 'ALL')
      );
      setSelectedSubOrg('ALL');
      setSelectedJabatan('ALL');
      setSearchTerm('');
      setShowVacantOnly(false);
      setCurrentPage(1);
    }
  }, [isOpen, initialFilter, session]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedLevel, selectedDpd, selectedSubOrg, selectedJabatan, searchTerm, showVacantOnly, pageSize]);

  const availableJabatanOptionsWithCount = useMemo(() => {
    const matched = members.filter((m) => {
      if (m.status !== 'Aktif') return false;
      if (selectedLevel !== 'ALL' && m.tingkatKepengurusan !== selectedLevel) return false;
      if (selectedDpd !== 'ALL' && !isDpdMatch(m.dpd, selectedDpd)) return false;
      return true;
    });

    const countMap = new Map<string, number>();
    matched.forEach((m) => {
      if (m.jabatan && m.jabatan.trim()) {
        const j = m.jabatan.trim();
        countMap.set(j, (countMap.get(j) || 0) + 1);
      }
    });

    const priority = ['Ketua', 'Sekretaris', 'Bendahara', 'Wakil Sekretaris', 'Wakil Bendahara'];
    const sortedDbRoles = Array.from(countMap.keys()).sort((a, b) => {
      const idxA = priority.indexOf(a);
      const idxB = priority.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });

    if (sortedDbRoles.length === 0) {
      const fallback =
        selectedLevel === 'DPW'
          ? LEVEL_PARTY_ROLES.DPW
          : selectedLevel === 'DPD'
          ? LEVEL_PARTY_ROLES.DPD
          : selectedLevel === 'DPC'
          ? LEVEL_PARTY_ROLES.DPC
          : selectedLevel === 'DPRt'
          ? LEVEL_PARTY_ROLES.DPRt
          : PARTY_ROLES;
      return fallback.map((r: string) => ({ role: r, count: 0 }));
    }

    return sortedDbRoles.map((r: string) => ({ role: r, count: countMap.get(r) || 0 }));
  }, [members, selectedLevel, selectedDpd]);

  useEffect(() => {
    if (
      selectedJabatan !== 'ALL' &&
      !availableJabatanOptionsWithCount.some((o) => o.role === selectedJabatan)
    ) {
      setSelectedJabatan('ALL');
    }
  }, [availableJabatanOptionsWithCount, selectedJabatan]);

  const baseScopeMembers = useMemo(() => {
    return members.filter((m) => {
      if (m.status !== 'Aktif') return false;
      if (selectedLevel !== 'ALL' && m.tingkatKepengurusan !== selectedLevel) return false;
      if (selectedDpd !== 'ALL' && !isDpdMatch(m.dpd, selectedDpd)) return false;
      if (isDpdScopedRole(session.role) && !isDpdMatch(m.dpd, session.dpdAccess)) return false;
      return true;
    });
  }, [members, selectedLevel, selectedDpd, session]);

  const { countPimpinan, countPertimbangan, countPakar } = useMemo(() => {
    let pimpinan = 0;
    let pertimbangan = 0;
    let pakar = 0;
    baseScopeMembers.forEach((m) => {
      const cat = getMemberSubOrgCategory(m);
      if (cat === 'PIMPINAN') pimpinan++;
      else if (cat === 'PERTIMBANGAN') pertimbangan++;
      else if (cat === 'PAKAR') pakar++;
    });
    return { countPimpinan: pimpinan, countPertimbangan: pertimbangan, countPakar: pakar };
  }, [baseScopeMembers]);

  const filteredList = useMemo(() => {
    const list = baseScopeMembers.filter((m) => {
      if (selectedSubOrg !== 'ALL' && getMemberSubOrgCategory(m) !== selectedSubOrg) return false;
      if (selectedJabatan !== 'ALL' && m.jabatan !== selectedJabatan) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          m.namaLengkap.toLowerCase().includes(q) ||
          m.jabatan.toLowerCase().includes(q) ||
          m.nik.includes(q) ||
          Boolean(m.nomorSK?.toLowerCase().includes(q)) ||
          Boolean(m.kodeReferral?.toLowerCase().includes(q)) ||
          m.dpc.toLowerCase().includes(q) ||
          m.dprt.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return sortMembersByHierarchy(list);
  }, [baseScopeMembers, selectedSubOrg, selectedJabatan, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredList.length);
  const paginatedList = useMemo(
    () => filteredList.slice(startIndex, endIndex),
    [filteredList, startIndex, endIndex]
  );

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const items: Array<number | 'ellipsis'> = [1];
    const windowStart = Math.max(2, safePage - 1);
    const windowEnd = Math.min(totalPages - 1, safePage + 1);
    if (windowStart > 2) items.push('ellipsis');
    for (let p = windowStart; p <= windowEnd; p++) items.push(p);
    if (windowEnd < totalPages - 1) items.push('ellipsis');
    items.push(totalPages);
    return items;
  }, [totalPages, safePage]);

  const goToPage = (nextPage: number) => {
    setCurrentPage(Math.max(1, Math.min(totalPages, nextPage)));
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dpdScopedMembers = useMemo(() => {
    return members.filter((m) => {
      if (m.status !== 'Aktif' || !m.isPengurus) return false;
      if (selectedDpd !== 'ALL' && !isDpdMatch(m.dpd, selectedDpd)) return false;
      return true;
    });
  }, [members, selectedDpd]);

  const { countDpw, countDpd, countDpc, countDprt } = useMemo(() => {
    let dpw = 0;
    let dpd = 0;
    let dpc = 0;
    let dprt = 0;
    dpdScopedMembers.forEach((m) => {
      if (m.tingkatKepengurusan === 'DPW') dpw++;
      else if (m.tingkatKepengurusan === 'DPD') dpd++;
      else if (m.tingkatKepengurusan === 'DPC') dpc++;
      else if (m.tingkatKepengurusan === 'DPRt') dprt++;
    });
    return { countDpw: dpw, countDpd: dpd, countDpc: dpc, countDprt: dprt };
  }, [dpdScopedMembers]);

  const dpdCompliance = useMemo(() => {
    if (selectedDpd === 'ALL' || selectedDpd === 'Sulawesi Utara') return null;
    return getDpdPimpinanCompliance(selectedDpd, members);
  }, [selectedDpd, members]);

  const modalTitle = useMemo(() => {
    if (selectedDpd !== 'ALL') {
      if (selectedLevel === 'DPC') return `Pengurus DPC di ${selectedDpd}`;
      if (selectedLevel === 'DPRt') return `Pengurus DPRt di ${selectedDpd}`;
      if (selectedLevel === 'DPD') return `Susunan Pengurus DPD ${selectedDpd}`;
      return `Daftar Pengurus Ber-SK ${selectedDpd}`;
    }
    if (selectedLevel === 'DPW') return 'Susunan Pengurus DPW Partai NasDem Sulut';
    if (selectedLevel === 'DPD') return 'Daftar Pengurus DPD Se-Sulawesi Utara';
    if (selectedLevel === 'DPC') return 'Daftar Pengurus DPC Kecamatan Se-Sulut';
    if (selectedLevel === 'DPRt') return 'Daftar Pengurus DPRt Basis Desa Se-Sulut';
    return 'Daftar Pengurus & Pejabat Struktural';
  }, [selectedDpd, selectedLevel]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs animate-backdrop-fade cursor-pointer"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex justify-end pl-0 sm:pl-10 pointer-events-none z-10">
        <div className="pointer-events-auto w-full sm:w-screen sm:max-w-2xl md:max-w-3xl lg:max-w-4xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-2xl flex flex-col h-dvh pt-safe-ios pb-safe animate-drawer-slide">
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md shrink-0 z-10">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  {modalTitle}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-semibold">
                  {filteredList.length} Pengurus Terdata
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedDpd !== 'ALL'
                  ? `Wilayah: ${selectedDpd} · Menampilkan pengurus ber-SK resmi`
                  : 'Partai NasDem Sulut · Legalitas SK, kode referral & basis domisili KTP'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {onOpenTerritorialMatrix && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenTerritorialMatrix(
                      selectedDpd !== 'ALL' ? selectedDpd : undefined,
                      undefined,
                      selectedLevel === 'ALL' ? 'DPD' : selectedLevel
                    );
                  }}
                  className="hidden sm:flex btn-white text-xs font-semibold px-3 py-1.5 rounded-lg items-center gap-1.5 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer shadow-2xs"
                  title="Buka tabel matriks untuk menginput atau mengedit jabatan"
                >
                  <span>Input Matriks Jabatan</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                title="Tutup Panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <DrilldownFilterBar
            session={session}
            selectedLevel={selectedLevel}
            setSelectedLevel={setSelectedLevel}
            selectedDpd={selectedDpd}
            setSelectedDpd={setSelectedDpd}
            selectedJabatan={selectedJabatan}
            setSelectedJabatan={setSelectedJabatan}
            selectedSubOrg={selectedSubOrg}
            setSelectedSubOrg={setSelectedSubOrg}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            showVacantOnly={showVacantOnly}
            setShowVacantOnly={setShowVacantOnly}
            dpdScopedTotal={dpdScopedMembers.length}
            countDpw={countDpw}
            countDpd={countDpd}
            countDpc={countDpc}
            countDprt={countDprt}
            filteredCount={filteredList.length}
            availableJabatanOptionsWithCount={availableJabatanOptionsWithCount}
            countOrganAll={baseScopeMembers.length}
            countPimpinan={countPimpinan}
            countPertimbangan={countPertimbangan}
            countPakar={countPakar}
            dpdCompliance={dpdCompliance}
          />

          {/* Scrollable Table Content */}
          <div ref={scrollContainerRef} className="flex-1 min-h-0 overflow-y-auto p-4">
            <div
              key={`${selectedLevel}-${selectedDpd}-${selectedSubOrg}-${showVacantOnly}-${safePage}`}
              className="animate-tab-enter"
            >
              {showVacantOnly && dpdCompliance ? (
                <DpdVacantSlotsTable
                  selectedDpd={selectedDpd}
                  dpdCompliance={dpdCompliance}
                  onCloseModal={onClose}
                  onOpenTerritorialMatrix={onOpenTerritorialMatrix}
                />
              ) : (
                <DrilldownMembersTable
                  paginatedList={paginatedList}
                  totalCount={filteredList.length}
                  startIndex={startIndex}
                />
              )}
            </div>
          </div>

          {!showVacantOnly && filteredList.length > 0 && (
            <DrilldownPaginationBar
              startIndex={startIndex}
              endIndex={endIndex}
              totalCount={filteredList.length}
              pageSize={pageSize}
              setPageSize={setPageSize}
              safePage={safePage}
              totalPages={totalPages}
              pageNumbers={pageNumbers}
              goToPage={goToPage}
            />
          )}

          {/* Drawer Footer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <span className="truncate max-w-lg">
              Sinkronisasi alamat KTP memastikan seluruh pengurus tetap terdaftar rapi pada basis DPRt masing-masing.
            </span>
            <button
              onClick={onClose}
              className="btn-white px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
            >
              Tutup Panel
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
