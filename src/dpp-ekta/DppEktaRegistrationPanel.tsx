import React from 'react';
import { Member, UserSession } from '../types';
import { DppEktaMemberPickerTab } from './DppEktaMemberPickerTab';
import { DppEktaFormTab } from './DppEktaFormTab';
import { DppEktaCardViewerTab } from './DppEktaCardViewerTab';
import { DppEktaConnectionBanner } from './DppEktaConnectionBanner';
import { useDppEktaRegistration } from './useDppEktaRegistration';

interface DppEktaRegistrationPanelProps {
  members: Member[];
  session?: UserSession;
  initialMember?: Member | null;
  onMemberEktaUpdated?: (nik: string, nokta: string, updatedMember?: Member) => void;
  onClose?: () => void;
}

export const DppEktaRegistrationPanel: React.FC<DppEktaRegistrationPanelProps> = ({
  members,
  session,
  initialMember,
  onMemberEktaUpdated,
}) => {
  const reg = useDppEktaRegistration({
    members,
    session,
    initialMember,
    onMemberEktaUpdated,
  });

  return (
    <div className="space-y-4">
      <DppEktaConnectionBanner
        connStatus={reg.connStatus}
        checkingConn={reg.checkingConn}
        onCheckStatus={reg.checkDppStatus}
        activeSubTab={reg.activeSubTab}
        setActiveSubTab={reg.setActiveSubTab}
        unregisteredCount={reg.stats.unregistered}
      />

      {reg.errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          Perhatian: {reg.errorMessage}
        </div>
      )}

      {reg.activeSubTab === 'pick_member' && (
        <DppEktaMemberPickerTab
          searchQuery={reg.searchQuery}
          setSearchQuery={reg.setSearchQuery}
          ektaFilter={reg.ektaFilter}
          setEktaFilter={reg.setEktaFilter}
          stats={reg.stats}
          filteredMembers={reg.filteredMembers}
          loadingMemberNik={reg.loadingMemberNik}
          onSelectMemberForForm={reg.populateFromMember}
          onViewMemberCard={(m) => {
            reg.setViewingNokta(m.nomorEKTA);
            reg.setViewingMemberName(m.namaLengkap);
            reg.setActiveSubTab('card_viewer');
          }}
        />
      )}

      {reg.activeSubTab === 'form' && (
        <DppEktaFormTab
          nik={reg.nik}
          setNik={reg.setNik}
          cleanNik={reg.cleanNik}
          namaLengkap={reg.namaLengkap}
          setNamaLengkap={reg.setNamaLengkap}
          tempatLahir={reg.tempatLahir}
          setTempatLahir={reg.setTempatLahir}
          tanggalLahir={reg.tanggalLahir}
          setTanggalLahir={reg.setTanggalLahir}
          jenisKelamin={reg.jenisKelamin}
          setJenisKelamin={reg.setJenisKelamin}
          golonganDarah={reg.golonganDarah}
          setGolonganDarah={reg.setGolonganDarah}
          statusPerkawinan={reg.statusPerkawinan}
          setStatusPerkawinan={reg.setStatusPerkawinan}
          agama={reg.agama}
          setAgama={reg.setAgama}
          pendidikan={reg.pendidikan}
          setPendidikan={reg.setPendidikan}
          pekerjaan={reg.pekerjaan}
          setPekerjaan={reg.setPekerjaan}
          sayap={reg.sayap}
          setSayap={reg.setSayap}
          dpd={reg.dpd}
          setDpd={reg.setDpd}
          dpc={reg.dpc}
          setDpc={reg.setDpc}
          dprt={reg.dprt}
          setDprt={reg.setDprt}
          rtNumber={reg.rtNumber}
          setRtNumber={reg.setRtNumber}
          rwNumber={reg.rwNumber}
          setRwNumber={reg.setRwNumber}
          alamatLengkap={reg.alamatLengkap}
          setAlamatLengkap={reg.setAlamatLengkap}
          nomorHP={reg.nomorHP}
          setNomorHP={reg.setNomorHP}
          email={reg.email}
          setEmail={reg.setEmail}
          fotoKtpUrl={reg.fotoKtpUrl}
          setFotoKtpUrl={reg.setFotoKtpUrl}
          fotoProfilUrl={reg.fotoProfilUrl}
          setFotoProfilUrl={reg.setFotoProfilUrl}
          saveToLocalMembers={reg.saveToLocalMembers}
          setSaveToLocalMembers={reg.setSaveToLocalMembers}
          onUploadFile={reg.handleUploadFile}
          checkingNikStatus={reg.checkingNikStatus}
          nikDppCheckInfo={reg.nikDppCheckInfo}
          setNikDppCheckInfo={reg.setNikDppCheckInfo}
          onCheckNikInDpp={reg.handleCheckNikInDpp}
          onSyncExistingEkta={reg.handleSyncExistingEkta}
          isSyncingExisting={reg.isSyncingExisting}
          manualEktaInput={reg.manualEktaInput}
          setManualEktaInput={reg.setManualEktaInput}
          availableSubdistricts={reg.availableSubdistricts}
          availableVillages={reg.availableVillages}
          isDpdLocked={reg.isDpdLocked}
          isDpcLocked={reg.isDpcLocked}
          isDprtLocked={reg.isDprtLocked}
          referralCode={reg.referralCode}
          setReferralCode={reg.setReferralCode}
          validatingReferral={reg.validatingReferral}
          referralError={reg.referralError}
          onValidateReferralCode={reg.handleValidateReferralCode}
          recruiterPreview={reg.recruiterPreview}
          ketuaPreview={reg.ketuaPreview}
          isSubmitting={reg.isSubmitting}
          onSubmit={reg.handleSubmitToDpp}
        />
      )}

      {reg.activeSubTab === 'card_viewer' && (
        <DppEktaCardViewerTab
          createdResult={reg.createdResult}
          viewingNokta={reg.viewingNokta}
          setViewingNokta={reg.setViewingNokta}
          viewingMemberName={reg.viewingMemberName}
          copiedEkta={reg.copiedEkta}
          onCopyEkta={reg.handleCopyEkta}
        />
      )}
    </div>
  );
};
