import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Member, UserSession } from '../types';
import nasdemLogo from '../assets/logo/logo_nasdem.png';
import { compressImageFile, generateSimulatedKtp } from '../utils/imageUtils';
import { canEditMember } from '../utils/permissionUtils';
import { MemberService } from '../services/memberService';
import { useDialog } from './ui/AppDialogProvider';
import { X } from 'lucide-react';
import {
  MemberHeroCard,
  MemberBiodataTab,
  MemberKtpTab,
  MemberEktaTab,
  MemberHistoryTab,
} from './member-detail';

interface MemberDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: Member | null;
  session: UserSession;
  onUpdateMember: (updatedMember: Member) => void;
  onOpenEdit: (member: Member) => void;
  onOpenStatusChange: (member: Member) => void;
  onOpenCardModal: (member: Member) => void;
  onOpenDppEktaModal?: (member: Member) => void;
}

export const MemberDetailModal: React.FC<MemberDetailModalProps> = ({
  isOpen,
  onClose,
  member,
  session,
  onUpdateMember,
  onOpenEdit,
  onOpenStatusChange,
  onOpenCardModal,
  onOpenDppEktaModal,
}) => {
  const { showAlert, showConfirm } = useDialog();
  const [activeTab, setActiveTab] = useState<'profile' | 'ktp' | 'ekta' | 'history'>('profile');
  const [isKtpZoomed, setIsKtpZoomed] = useState<boolean>(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [isUploadingKtp, setIsUploadingKtp] = useState<boolean>(false);
  const [isRefreshingDetail, setIsRefreshingDetail] = useState<boolean>(false);
  const [freshMember, setFreshMember] = useState<Member | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const ktpInputRef = useRef<HTMLInputElement>(null);

  const refreshMemberFromServer = useCallback(async (targetNik: string) => {
    if (!targetNik) return;
    setIsRefreshingDetail(true);
    try {
      const fetched = await MemberService.getByNik(targetNik);
      if (fetched && fetched.nik === targetNik) {
        setFreshMember(fetched);
      }
    } finally {
      setIsRefreshingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !member?.nik) {
      setFreshMember(null);
      return;
    }
    setActiveTab('profile');
    setIsKtpZoomed(false);
    setFreshMember(null);
    refreshMemberFromServer(member.nik);
  }, [isOpen, member?.nik, refreshMemberFromServer]);

  if (!isOpen || !member) return null;

  const activeMember: Member =
    freshMember && freshMember.nik === member.nik
      ? {
          ...member,
          ...freshMember,
          fotoProfilUrl: freshMember.fotoProfilUrl ?? member.fotoProfilUrl,
          fotoKtpUrl: freshMember.fotoKtpUrl ?? member.fotoKtpUrl,
          statusKtpVerified: Boolean(freshMember.fotoKtpUrl ?? member.fotoKtpUrl),
        }
      : member;

  const canEdit = canEditMember(session, activeMember);

  // Handle Photo Profile Upload
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingPhoto(true);
      const compressedDataUrl = await compressImageFile(file, 500, 500, 0.8);
      const updated: Member = {
        ...activeMember,
        fotoProfilUrl: compressedDataUrl,
        terakhirDiubah: new Date().toISOString().replace('T', ' ').substring(0, 16),
        diubahOleh: session.adminName,
      };
      setFreshMember(updated);
      onUpdateMember(updated);
      setFeedbackMsg('Foto profil kader berhasil diperbarui.');
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err) {
      console.error(err);
      await showAlert({
        variant: 'danger',
        title: 'Gagal Mengunggah Foto',
        message: 'Berkas foto profil tidak dapat diproses. Pastikan format gambar valid (JPG/PNG).',
      });
    } finally {
      setIsUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  // Remove Photo Profile
  const handleRemovePhoto = async () => {
    const confirmed = await showConfirm({
      variant: 'danger',
      title: 'Hapus Foto Profil',
      message: 'Apakah Anda yakin ingin menghapus foto profil kader ini?',
      detail: member.namaLengkap,
      confirmText: 'Hapus Foto',
      cancelText: 'Batal',
    });

    if (confirmed) {
      const updated: Member = {
        ...activeMember,
        fotoProfilUrl: undefined,
        terakhirDiubah: new Date().toISOString().replace('T', ' ').substring(0, 16),
        diubahOleh: session.adminName,
      };
      setFreshMember(updated);
      onUpdateMember(updated);
      setFeedbackMsg('Foto profil berhasil dihapus.');
      setTimeout(() => setFeedbackMsg(null), 3000);
    }
  };

  // Handle KTP Upload
  const handleKtpUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingKtp(true);
      const compressedDataUrl = await compressImageFile(file, 900, 600, 0.8);
      const updated: Member = {
        ...activeMember,
        fotoKtpUrl: compressedDataUrl,
        statusKtpVerified: true,
        terakhirDiubah: new Date().toISOString().replace('T', ' ').substring(0, 16),
        diubahOleh: session.adminName,
      };
      setFreshMember(updated);
      onUpdateMember(updated);
      setFeedbackMsg('Berkas foto KTP berhasil diunggah dan terverifikasi.');
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err) {
      console.error(err);
      await showAlert({
        variant: 'danger',
        title: 'Gagal Mengunggah KTP',
        message: 'Berkas foto KTP tidak dapat diproses. Pastikan format gambar valid (JPG/PNG).',
      });
    } finally {
      setIsUploadingKtp(false);
      if (ktpInputRef.current) ktpInputRef.current.value = '';
    }
  };

  // Generate Simulated KTP
  const handleGenerateSimulatedKtp = () => {
    const ktpDataUrl = generateSimulatedKtp(
      activeMember.nik,
      activeMember.namaLengkap,
      activeMember.dpd,
      activeMember.dpc,
      activeMember.dprt
    );
    const updated: Member = {
      ...activeMember,
      fotoKtpUrl: ktpDataUrl,
      statusKtpVerified: true,
      terakhirDiubah: new Date().toISOString().replace('T', ' ').substring(0, 16),
      diubahOleh: session.adminName,
    };
    setFreshMember(updated);
    onUpdateMember(updated);
    setFeedbackMsg('Simulasi KTP Elektronik resmi berhasil di-generate.');
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  // Remove KTP
  const handleRemoveKtp = async () => {
    const confirmed = await showConfirm({
      variant: 'danger',
      title: 'Hapus Arsip Foto KTP',
      message: 'Apakah Anda yakin ingin menghapus arsip foto KTP kader ini?',
      detail: `${member.namaLengkap} · NIK ${member.nik}`,
      confirmText: 'Hapus Arsip KTP',
      cancelText: 'Batal',
    });

    if (confirmed) {
      const updated: Member = {
        ...activeMember,
        fotoKtpUrl: undefined,
        statusKtpVerified: false,
        terakhirDiubah: new Date().toISOString().replace('T', ' ').substring(0, 16),
        diubahOleh: session.adminName,
      };
      setFreshMember(updated);
      onUpdateMember(updated);
      setFeedbackMsg('Arsip KTP berhasil dihapus.');
      setTimeout(() => setFeedbackMsg(null), 3000);
    }
  };

  // Generate WhatsApp message
  const handleWhatsApp = async () => {
    if (!member.nomorHP || member.nomorHP === '-') {
      await showAlert({
        variant: 'info',
        title: 'Nomor Kontak Belum Tersedia',
        message: 'Nomor HP / WhatsApp untuk kader ini belum tercatat pada database.',
        detail: member.namaLengkap,
      });
      return;
    }
    const cleanPhone = member.nomorHP.replace(/[^0-9]/g, '');
    const formattedPhone = cleanPhone.startsWith('0')
      ? '62' + cleanPhone.substring(1)
      : cleanPhone.startsWith('62')
      ? cleanPhone
      : '62' + cleanPhone;

    const message = encodeURIComponent(
      `Halo Kakak ${member.namaLengkap}, Salam Restorasi! Kami dari Sekretariat DPW Partai NasDem Provinsi Sulawesi Utara menghubungi terkait pendataan keanggotaan (No e-KTA: ${member.nomorEKTA}).`
    );
    window.open(`https://wa.me/${formattedPhone}?text=${message}`, '_blank');
  };

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-hidden">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
          onClick={onClose}
        />

        {/* Slide-over Right Drawer Container */}
        <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
          <div className="w-full sm:w-screen sm:max-w-3xl lg:max-w-4xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-2xl flex flex-col h-dvh pt-safe-ios pb-safe transform transition-all ease-in-out duration-300 animate-in slide-in-from-right">
            {/* Header Bar */}
            <div className="flex items-center justify-between px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md sticky top-0 z-10 shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 pr-2">
                <img
                  src={nasdemLogo}
                  alt="Logo Partai NasDem"
                  className="h-8 sm:h-9 w-auto object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <h3 className="text-xs sm:text-base font-bold text-slate-900 dark:text-white truncate">
                      Detail Profil & Dokumen Kader
                    </h3>
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider px-1.5 sm:px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0">
                      DPW Sulut
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Data Pokok Anggota · e-KTA Mandiri & Verifikasi Arsip KTP
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer transition-colors shrink-0"
                title="Tutup Panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Feedback Toast */}
            {feedbackMsg && (
              <div className="bg-emerald-500 text-white text-xs px-4 py-2 flex items-center justify-between font-medium animate-in fade-in">
                <span>{feedbackMsg}</span>
                <button type="button" onClick={() => setFeedbackMsg(null)} className="cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Member Hero Visual Card */}
            <MemberHeroCard
              member={activeMember}
              canEdit={canEdit}
              isUploadingPhoto={isUploadingPhoto}
              onPhotoUploadClick={() => photoInputRef.current?.click()}
              onOpenStatusChange={onOpenStatusChange}
              onOpenEdit={onOpenEdit}
              onOpenCardModal={onOpenCardModal}
              onWhatsApp={handleWhatsApp}
            />

            {/* Hidden file input for photo */}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoUpload}
            />

            {/* Hidden file input for KTP */}
            <input
              ref={ktpInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleKtpUpload}
            />

            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 px-3.5 sm:px-5 pt-2 sm:pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium overflow-x-auto no-scrollbar shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`pb-3 px-3 border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'profile'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span>Biodata &amp; Struktur</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('ktp')}
                className={`pb-3 px-3 border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'ktp'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span>Foto KTP Asli ({activeMember.fotoKtpUrl ? 'Tersedia' : 'Belum Ada'})</span>
                {activeMember.fotoKtpUrl && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('ekta')}
                className={`pb-3 px-3 border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'ekta'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span>Visual Kartu e-KTA</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`pb-3 px-3 border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'history'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span>Riwayat Mutasi &amp; Audit</span>
              </button>
            </div>

            {/* Tab Content Body */}
            <div className="p-3.5 sm:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {activeTab === 'profile' && (
                <MemberBiodataTab
                  member={activeMember}
                  canEdit={canEdit}
                  isUploadingPhoto={isUploadingPhoto}
                  onPhotoUploadClick={() => photoInputRef.current?.click()}
                  onRemovePhoto={handleRemovePhoto}
                />
              )}

              {activeTab === 'ktp' && (
                <MemberKtpTab
                  member={activeMember}
                  canEdit={canEdit}
                  isUploadingKtp={isUploadingKtp}
                  isRefreshingKtp={isRefreshingDetail}
                  onKtpUploadClick={() => ktpInputRef.current?.click()}
                  onGenerateSimulatedKtp={handleGenerateSimulatedKtp}
                  onRemoveKtp={handleRemoveKtp}
                  onRefreshKtp={() => refreshMemberFromServer(activeMember.nik)}
                  isKtpZoomed={isKtpZoomed}
                  setIsKtpZoomed={setIsKtpZoomed}
                />
              )}

              {activeTab === 'ekta' && (
                <MemberEktaTab
                  member={activeMember}
                  onOpenCardModal={onOpenCardModal}
                  onOpenDppEktaModal={onOpenDppEktaModal}
                />
              )}

              {activeTab === 'history' && (
                <MemberHistoryTab member={activeMember} />
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 px-4 py-3 sm:px-5 sm:py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs shrink-0">
              <span className="text-slate-500 dark:text-slate-400 font-mono text-[10px] sm:text-[11px] text-center sm:text-left truncate">
                ID NIK: {member.nik} · DPW Partai NasDem Sulut
              </span>
              <button
                type="button"
                onClick={onClose}
                className="btn-white w-full sm:w-auto px-4 py-2 sm:py-1.5 rounded-xl font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
