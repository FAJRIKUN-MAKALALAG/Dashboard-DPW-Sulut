import React from 'react';
import { X } from 'lucide-react';
import { Member } from '../types';
import { DppEktaRegistrationPanel } from './DppEktaRegistrationPanel';

interface DppEktaModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  initialMember?: Member | null;
  onMemberEktaUpdated?: (nik: string, nokta: string) => void;
}

export const DppEktaModal: React.FC<DppEktaModalProps> = ({
  isOpen,
  onClose,
  members,
  initialMember = null,
  onMemberEktaUpdated,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Pendaftaran Anggota &amp; Penerbitan e-KTA Resmi
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Penerbitan langsung 16 digit Nomor e-KTA Resmi DPP &amp; Kartu Digital dari portal pusat tanpa OTP anggota
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Tutup Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3 sm:p-5 overflow-y-auto flex-1">
          <DppEktaRegistrationPanel
            members={members}
            initialMember={initialMember}
            onMemberEktaUpdated={onMemberEktaUpdated}
            onClose={onClose}
          />
        </div>
      </div>
    </div>
  );
};
