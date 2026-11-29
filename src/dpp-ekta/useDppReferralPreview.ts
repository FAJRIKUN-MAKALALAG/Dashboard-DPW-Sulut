import { useEffect, useState } from 'react';
import { DirectLeaderInfo, UserSession } from '../types';
import { referralService } from '../services/referralService';

export interface RecruiterPreviewInfo {
  nama: string;
  jabatan: string;
  nik: string;
  kodeReferral?: string;
}

const DPW_APEX_LEADER: DirectLeaderInfo = {
  nik: '-',
  nama: 'Ketua DPW Partai NasDem Sulawesi Utara',
  jabatan: 'Ketua DPW Sulawesi Utara',
  tingkat: 'DPW',
  kodeReferral: 'NSD-DPW-SULUT',
};

export function capLeaderAtDpwSulut(
  leader?: DirectLeaderInfo | null
): DirectLeaderInfo | null {
  if (!leader) return null;
  const tingkat = (leader.tingkat || '').toUpperCase().trim();
  const jabatan = (leader.jabatan || '').toLowerCase();
  if (tingkat === 'DPP' || jabatan.includes('ketua umum')) {
    return DPW_APEX_LEADER;
  }
  return leader;
}

export function useDppReferralPreview(session?: UserSession) {
  const [referralCode, setReferralCode] = useState('');
  const [validatingReferral, setValidatingReferral] = useState(false);
  const [referralError, setReferralError] = useState<string | null>(null);
  const [recruiterPreview, setRecruiterPreview] = useState<RecruiterPreviewInfo | null>(null);
  const [ketuaPreview, setKetuaPreview] = useState<DirectLeaderInfo | null>(null);

  useEffect(() => {
    let active = true;
    const loadMyReferral = async () => {
      try {
        const profile = await referralService.getMyReferralProfile();
        if (!active) return;
        if (profile.kodeReferral) setReferralCode(profile.kodeReferral);
        setRecruiterPreview({
          nama: profile.namaLengkap || session?.adminName || 'Pengurus NasDem',
          jabatan: profile.jabatan || session?.jabatan || 'Pengurus',
          nik: profile.nik || session?.adminNik || '',
          kodeReferral: profile.kodeReferral,
        });
        setKetuaPreview(capLeaderAtDpwSulut(profile.ketuaLangsung));
      } catch {
        if (!active || !session) return;
        setRecruiterPreview({
          nama: session.adminName || 'Pengurus NasDem',
          jabatan: session.jabatan || session.role,
          nik: session.adminNik || '',
        });
      }
    };
    loadMyReferral();
    return () => {
      active = false;
    };
  }, [session?.adminNik, session?.adminName, session?.jabatan, session?.role]);

  const handleValidateReferralCode = async (overrideCode?: string) => {
    const code = (overrideCode ?? referralCode).trim().toUpperCase();
    if (!code) {
      setReferralError('Masukkan kode referral kader terlebih dahulu.');
      return;
    }
    setValidatingReferral(true);
    setReferralError(null);
    try {
      const res = await referralService.validateReferralCode(code);
      if (res.valid && res.recruiter) {
        setReferralCode(res.recruiter.kodeReferral || code);
        setRecruiterPreview({
          nama: res.recruiter.namaLengkap,
          jabatan: res.recruiter.jabatan,
          nik: res.recruiter.nik,
          kodeReferral: res.recruiter.kodeReferral || code,
        });
        setKetuaPreview(capLeaderAtDpwSulut(res.directLeader));
      } else {
        setReferralError(res.error || 'Kode referral tidak ditemukan.');
      }
    } catch {
      setReferralError('Gagal memvalidasi kode referral.');
    } finally {
      setValidatingReferral(false);
    }
  };

  return {
    referralCode,
    setReferralCode,
    validatingReferral,
    referralError,
    handleValidateReferralCode,
    recruiterPreview,
    ketuaPreview,
  };
}
