import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Member, UserSession } from '../types';
import { SULUT_REGIONS } from '../data/sulutRegions';
import { isDpdMatch } from '../utils/structureReadinessUtils';
import { compressImageFile } from '../utils/imageUtils';
import { MemberService } from '../services/memberService';
import { decodeIndonesianNik } from '../utils/nikDecoder';
import { dppEktaService, DppCreateKtaResult } from './dppEktaService';
import { useDppTerritoryScope } from './useDppTerritoryScope';
import { useDppReferralPreview } from './useDppReferralPreview';
import {
  computeEktaStats,
  filterMembersForEktaPicker,
  mapMemberToDppFormValues,
} from './dppFormHelpers';

interface UseDppEktaRegistrationArgs {
  members: Member[];
  session?: UserSession;
  initialMember?: Member | null;
  onMemberEktaUpdated?: (nik: string, nokta: string, updatedMember?: Member) => void;
}

export function useDppEktaRegistration({
  members,
  session,
  initialMember,
  onMemberEktaUpdated,
}: UseDppEktaRegistrationArgs) {
  const territory = useDppTerritoryScope(session);
  const referral = useDppReferralPreview(session);

  const [activeSubTab, setActiveSubTab] = useState<'form' | 'pick_member' | 'card_viewer'>('form');

  const [searchQuery, setSearchQuery] = useState('');
  const [ektaFilter, setEktaFilter] = useState<'ALL' | 'UNREGISTERED' | 'REGISTERED'>('UNREGISTERED');
  const [loadingMemberNik, setLoadingMemberNik] = useState<string | null>(null);

  const [nik, setNik] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [golonganDarah, setGolonganDarah] = useState('');
  const [statusPerkawinan, setStatusPerkawinan] = useState('B');
  const [agama, setAgama] = useState('Kristen Protestan');
  const [pendidikan, setPendidikan] = useState('4');
  const [pekerjaan, setPekerjaan] = useState('');
  const [sayap, setSayap] = useState('');

  const [rtNumber, setRtNumber] = useState('1');
  const [rwNumber, setRwNumber] = useState('1');
  const [alamatLengkap, setAlamatLengkap] = useState('');
  const [nomorHP, setNomorHP] = useState('');
  const [email, setEmail] = useState('');
  const [fotoKtpUrl, setFotoKtpUrl] = useState('');
  const [fotoProfilUrl, setFotoProfilUrl] = useState('');
  const [saveToLocalMembers, setSaveToLocalMembers] = useState(true);

  const [checkingNikStatus, setCheckingNikStatus] = useState(false);
  const [nikDppCheckInfo, setNikDppCheckInfo] = useState<{
    checked: boolean;
    existsInDpp: boolean;
    nomorEktaDpp?: string;
    namaDpp?: string;
    existsInLocal: boolean;
  } | null>(null);
  const [manualEktaInput, setManualEktaInput] = useState('');
  const [isSyncingExisting, setIsSyncingExisting] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<DppCreateKtaResult | null>(null);
  const [viewingNokta, setViewingNokta] = useState<string>('');
  const [viewingMemberName, setViewingMemberName] = useState<string>('');
  const [copiedEkta, setCopiedEkta] = useState(false);

  const populateFromMember = async (m: Member) => {
    setLoadingMemberNik(m.nik);
    setErrorMessage(null);
    setCreatedResult(null);
    setNikDppCheckInfo(null);

    let fullMember = m;
    try {
      const fetched = await MemberService.getByNik(m.nik);
      if (fetched) fullMember = fetched;
    } catch {
      /* gunakan data m yang ada */
    } finally {
      setLoadingMemberNik(null);
    }

    const mapped = mapMemberToDppFormValues(fullMember);
    lastAutoDecodedNikRef.current = mapped.nik;
    hasManualTerritoryRef.current = true;
    setNik(mapped.nik);
    setNamaLengkap(mapped.namaLengkap);
    setTempatLahir(mapped.tempatLahir);
    if (mapped.golonganDarah) setGolonganDarah(mapped.golonganDarah);
    setTanggalLahir(mapped.tanggalLahir);
    setJenisKelamin(mapped.jenisKelamin);
    setAgama(mapped.agama);
    setPekerjaan(mapped.pekerjaan);
    if (!territory.isDpdLocked) territory.setDpd(mapped.dpd);
    if (!territory.isDpcLocked) territory.setDpc(mapped.dpc);
    if (!territory.isDprtLocked) territory.setDprt(mapped.dprt);
    setAlamatLengkap(mapped.alamatLengkap);
    setNomorHP(mapped.nomorHP);
    setEmail(mapped.email);
    setFotoKtpUrl(mapped.fotoKtpUrl);
    setFotoProfilUrl(mapped.fotoProfilUrl);
    setActiveSubTab('form');
  };

  useEffect(() => {
    if (initialMember) populateFromMember(initialMember);
  }, [initialMember]);

  const cleanNik = useMemo(() => nik.replace(/[^0-9]/g, '').trim(), [nik]);
  const lastAutoDecodedNikRef = useRef<string>('');
  const hasManualTerritoryRef = useRef<boolean>(false);

  const handleSetDpd = (val: string) => {
    hasManualTerritoryRef.current = true;
    territory.setDpd(val);
  };
  const handleSetDpc = (val: string) => {
    hasManualTerritoryRef.current = true;
    territory.setDpc(val);
  };
  const handleSetDprt = (val: string) => {
    hasManualTerritoryRef.current = true;
    territory.setDprt(val);
  };

  useEffect(() => {
    if (cleanNik.length === 16 && lastAutoDecodedNikRef.current !== cleanNik) {
      lastAutoDecodedNikRef.current = cleanNik;
      const dec = decodeIndonesianNik(cleanNik);
      if (dec.isValidFormat) {
        if (!tanggalLahir && dec.tanggalLahir) setTanggalLahir(dec.tanggalLahir);
        if (dec.jenisKelamin) setJenisKelamin(dec.jenisKelamin);
        if (!tempatLahir && dec.tempatLahirSuggestion) setTempatLahir(dec.tempatLahirSuggestion);
        if (!territory.isDpdLocked && !hasManualTerritoryRef.current && dec.dpdName) {
          const matchedReg = SULUT_REGIONS.find((r) => isDpdMatch(r.name, dec.dpdName));
          if (matchedReg) {
            territory.setDpd(matchedReg.name);
            if (!territory.isDpcLocked && matchedReg.subdistricts[0]) {
              territory.setDpc(matchedReg.subdistricts[0].name);
              if (!territory.isDprtLocked) {
                territory.setDprt('');
              }
            }
          }
        }
      }
    } else if (cleanNik.length < 16) {
      lastAutoDecodedNikRef.current = '';
    }
  }, [cleanNik]);

  const stats = useMemo(() => computeEktaStats(members), [members]);
  const filteredMembers = useMemo(
    () => filterMembersForEktaPicker(members, searchQuery, ektaFilter),
    [members, searchQuery, ektaFilter]
  );

  const handleCheckNikInDpp = async () => {
    if (cleanNik.length < 9) {
      setErrorMessage('Masukkan minimal 9-16 digit NIK terlebih dahulu.');
      return;
    }
    setCheckingNikStatus(true);
    setErrorMessage(null);
    try {
      const res = await dppEktaService.checkKtp(cleanNik);
      setNikDppCheckInfo({
        checked: true,
        existsInDpp: res.existsInDpp,
        nomorEktaDpp: res.nomorEktaDpp,
        namaDpp: res.namaDpp,
        existsInLocal: res.existsInLocal,
      });
      if (res.nomorEktaDpp) setManualEktaInput(res.nomorEktaDpp);
      const isGabriela =
        (res.namaDpp || '').toLowerCase().includes('gabriela') ||
        (res.namaDpp || '').toLowerCase().includes('senduk');
      if (res.namaDpp && !isGabriela) setNamaLengkap(res.namaDpp);
      if (res.phoneDpp && !nomorHP.trim()) setNomorHP(res.phoneDpp);
      if (res.fotoKtpDpp && !fotoKtpUrl) setFotoKtpUrl(res.fotoKtpDpp);
      if (res.fotoProfilDpp && !fotoProfilUrl) setFotoProfilUrl(res.fotoProfilDpp);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal memeriksa NIK ke server DPP.');
    } finally {
      setCheckingNikStatus(false);
    }
  };

  const handleSyncExistingEkta = async () => {
    if (cleanNik.length < 9) {
      setErrorMessage('Masukkan NIK yang valid terlebih dahulu.');
      return;
    }
    const ektaToSync = manualEktaInput.trim() || nikDppCheckInfo?.nomorEktaDpp;
    if (!ektaToSync) {
      setErrorMessage('Silakan ketik nomor e-KTA resmi 16 digit Anda (contoh: 2574055961675481).');
      return;
    }
    const effectiveDpd = territory.isDpdLocked ? territory.lockedDpdName : territory.dpd;
    const effectiveDpc = territory.isDpcLocked ? territory.lockedDpcName : territory.dpc;
    const effectiveDprt = territory.isDprtLocked ? territory.lockedDprtName : territory.dprt;
    const lockErr = territory.validateLockedTerritory(effectiveDpd, effectiveDpc, effectiveDprt);
    if (lockErr) {
      setErrorMessage(lockErr);
      return;
    }

    setIsSyncingExisting(true);
    setErrorMessage(null);
    try {
      const { result, mappedMember } = await dppEktaService.syncExistingKta(cleanNik, ektaToSync, {
        namaLengkap: namaLengkap.trim() || undefined,
        dpd: effectiveDpd,
        dpc: effectiveDpc,
        dprt: effectiveDprt,
        kaderPerekrutKodeReferral: referral.referralCode.trim() || undefined,
        kaderPerekrutNik: referral.recruiterPreview?.nik || session?.adminNik || undefined,
        kaderPerekrutNama: referral.recruiterPreview?.nama || session?.adminName || undefined,
        kaderPerekrutJabatan: referral.recruiterPreview?.jabatan || session?.jabatan || undefined,
      });
      setCreatedResult(result);
      const syncedEkta = result.nomor_ekta || ektaToSync;
      if (syncedEkta) {
        onMemberEktaUpdated?.(cleanNik, syncedEkta, mappedMember);
        setViewingNokta(syncedEkta);
        setViewingMemberName(namaLengkap.trim() || 'Kader NasDem');
        setActiveSubTab('card_viewer');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal menyinkronkan e-KTA resmi dari DPP Pusat.');
    } finally {
      setIsSyncingExisting(false);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>, target: 'ktp' | 'profil') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(
        file,
        target === 'ktp' ? 1400 : 600,
        target === 'ktp' ? 1000 : 600,
        0.85
      );
      if (target === 'ktp') setFotoKtpUrl(compressed);
      else setFotoProfilUrl(compressed);
    } catch {
      setErrorMessage('Gagal memproses berkas gambar.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitToDpp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMessage(null);
    setCreatedResult(null);

    if (nikDppCheckInfo?.existsInDpp) {
      await handleSyncExistingEkta();
      return;
    }
    if (!fotoProfilUrl) {
      setErrorMessage('Pasfoto Profil Kader wajib diunggah.');
      return;
    }
    if (!fotoKtpUrl) {
      setErrorMessage('Foto e-KTP wajib diunggah.');
      return;
    }
    if (cleanNik.length !== 16) {
      setErrorMessage('NIK sesuai KTP wajib terdiri dari tepat 16 digit angka.');
      return;
    }
    if (!namaLengkap.trim()) {
      setErrorMessage('Nama Lengkap sesuai KTP wajib diisi.');
      return;
    }

    const effectiveDpd = (territory.isDpdLocked ? territory.lockedDpdName : territory.dpd).trim();
    const effectiveDpc = (territory.isDpcLocked ? territory.lockedDpcName : territory.dpc).trim();
    const effectiveDprt = (territory.isDprtLocked ? territory.lockedDprtName : territory.dprt).trim();
    if (!effectiveDpd || !effectiveDpc || !effectiveDprt || !alamatLengkap.trim()) {
      setErrorMessage('Lengkapi seluruh wilayah domisili dan alamat lengkap (DPD, DPC, DPRt, Alamat Domisili).');
      return;
    }
    const lockErr = territory.validateLockedTerritory(effectiveDpd, effectiveDpc, effectiveDprt);
    if (lockErr) {
      setErrorMessage(lockErr);
      return;
    }

    setIsSubmitting(true);
    try {
      const { result, mappedMember } = await dppEktaService.createKta({
        nik: cleanNik,
        namaLengkap: namaLengkap.trim(),
        tempatLahir: tempatLahir.trim() || 'MANADO',
        tanggalLahir: tanggalLahir || '1990-01-01',
        jenisKelamin: jenisKelamin || 'Laki-laki',
        golonganDarah: golonganDarah || 'O',
        statusPerkawinan: statusPerkawinan || 'B',
        agama: agama || 'Kristen Protestan',
        pendidikan: pendidikan || '4',
        pekerjaan: pekerjaan.trim() || 'Wiraswasta',
        sayap,
        dpd: effectiveDpd,
        dpc: effectiveDpc,
        dprt: effectiveDprt,
        rtNumber: rtNumber || '1',
        rwNumber: rwNumber || '1',
        alamatLengkap: alamatLengkap.trim(),
        nomorHP: nomorHP.trim() || '081234567890',
        email: email.trim() || undefined,
        fotoKtpUrl: fotoKtpUrl || undefined,
        fotoProfilUrl: fotoProfilUrl || undefined,
        saveToLocalMembers,
        kaderPerekrutKodeReferral: referral.referralCode.trim() || undefined,
        kaderPerekrutNik: referral.recruiterPreview?.nik || session?.adminNik || undefined,
        kaderPerekrutNama: referral.recruiterPreview?.nama || session?.adminName || undefined,
        kaderPerekrutJabatan: referral.recruiterPreview?.jabatan || session?.jabatan || undefined,
      });

      setCreatedResult(result);
      if (result.nomor_ekta) {
        onMemberEktaUpdated?.(cleanNik, result.nomor_ekta, mappedMember);
        setViewingNokta(result.nomor_ekta);
        setViewingMemberName(namaLengkap.trim());
        setActiveSubTab('card_viewer');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal menerbitkan e-KTA ke portal Digital NasDem DPP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyEkta = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEkta(true);
    setTimeout(() => setCopiedEkta(false), 2000);
  };

  return {
    activeSubTab, setActiveSubTab,
    searchQuery, setSearchQuery, ektaFilter, setEktaFilter,
    loadingMemberNik, populateFromMember, stats, filteredMembers,
    handleUploadFile,
    nik, setNik, cleanNik,
    namaLengkap, setNamaLengkap,
    tempatLahir, setTempatLahir,
    tanggalLahir, setTanggalLahir,
    jenisKelamin, setJenisKelamin,
    golonganDarah, setGolonganDarah,
    statusPerkawinan, setStatusPerkawinan,
    agama, setAgama,
    pendidikan, setPendidikan,
    pekerjaan, setPekerjaan,
    sayap, setSayap,
    dpd: territory.dpd, setDpd: handleSetDpd,
    dpc: territory.dpc, setDpc: handleSetDpc,
    dprt: territory.dprt, setDprt: handleSetDprt,
    availableSubdistricts: territory.availableSubdistricts,
    availableVillages: territory.availableVillages,
    isDpdLocked: territory.isDpdLocked,
    isDpcLocked: territory.isDpcLocked,
    isDprtLocked: territory.isDprtLocked,
    rtNumber, setRtNumber, rwNumber, setRwNumber,
    alamatLengkap, setAlamatLengkap, nomorHP, setNomorHP, email, setEmail,
    fotoKtpUrl, setFotoKtpUrl, fotoProfilUrl, setFotoProfilUrl,
    saveToLocalMembers, setSaveToLocalMembers,
    checkingNikStatus, nikDppCheckInfo, setNikDppCheckInfo,
    handleCheckNikInDpp, handleSyncExistingEkta,
    isSyncingExisting, manualEktaInput, setManualEktaInput,
    ...referral,
    isSubmitting, errorMessage, createdResult,
    viewingNokta, setViewingNokta, viewingMemberName, setViewingMemberName,
    copiedEkta, handleCopyEkta, handleSubmitToDpp,
  };
}
