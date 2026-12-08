import React from 'react';
import { Member, UserSession, AuditLog, DeletionRequest, MemberStatus } from '../../types';
import { AppModalsState } from '../../hooks/useAppModals';
import {
  AddMemberModal,
  EditMemberModal,
  MemberDetailModal,
  EKtaCardModal,
  StatusChangeModal,
  DeletionRequestModal,
  DeletionApprovalModal,
  RoleSwitcherModal,
  AuditTrailModal,
  ExecutiveReportPrintModal,
  InstallPwaModal,
} from './index';
import { TemplateDownloadHubModal } from '../territorial/TemplateDownloadHubModal';
import { ReferralHubModal } from '../referral/ReferralHubModal';
import { DppEktaModal } from '../../dpp-ekta';
import { SuperAdminChatInboxModal } from '../chat';

interface AppModalsContainerProps {
  modals: AppModalsState;
  members: Member[];
  auditLogs: AuditLog[];
  deletionRequests: DeletionRequest[];
  session: UserSession;
  onSelectSession: (s: UserSession) => void;
  onAddMember: (m: Member) => void;
  onEditMember: (m: Member, originalNik: string) => void;
  onSaveStatus: (nik: string, newStatus: MemberStatus, reason: string) => void;
  onSubmitDeletionRequest: (member: Member, reason: string) => void;
  onApproveDeletionRequest: (requestId: string, notes?: string) => void;
  onRejectDeletionRequest: (requestId: string, notes: string) => void;
  onRecordAuditLog: (log: Omit<AuditLog, 'id' | 'timestamp'>) => void;
  onNavigateToTerritory: (dpd?: string, dpc?: string, level?: 'DPW' | 'DPD' | 'DPC' | 'DPRt') => void;
  onClearAuditLogs?: () => void;
  onMemberEktaUpdated?: (nik: string, nokta: string) => void;
  onNavigateToDppEkta?: (m?: Member) => void;
  isInstallPwaOpen?: boolean;
  onCloseInstallPwa?: () => void;
  isInstallable?: boolean;
  isInstalled?: boolean;
  isIos?: boolean;
  isAndroid?: boolean;
  isInAppBrowser?: boolean;
  isQrInstallMode?: boolean;
  onTriggerInstall?: () => Promise<'accepted' | 'dismissed' | 'manual'>;
  isSuperAdminInboxOpen?: boolean;
  onCloseSuperAdminInbox?: () => void;
}

export const AppModalsContainer: React.FC<AppModalsContainerProps> = ({
  modals,
  members,
  auditLogs,
  deletionRequests,
  session,
  onSelectSession,
  onAddMember,
  onEditMember,
  onSaveStatus,
  onSubmitDeletionRequest,
  onApproveDeletionRequest,
  onRejectDeletionRequest,
  onRecordAuditLog,
  onNavigateToTerritory,
  onClearAuditLogs,
  onMemberEktaUpdated,
  onNavigateToDppEkta,
  isInstallPwaOpen,
  onCloseInstallPwa,
  isInstallable,
  isInstalled,
  isIos,
  isAndroid,
  isInAppBrowser,
  isQrInstallMode,
  onTriggerInstall,
  isSuperAdminInboxOpen,
  onCloseSuperAdminInbox,
}) => {
  return (
    <>
      <TemplateDownloadHubModal
        isOpen={modals.isTemplateHubOpen}
        onClose={() => modals.setIsTemplateHubOpen(false)}
        session={session}
        onOpenTerritorialMatrix={(dpd, dpc, level) => {
          modals.setIsTemplateHubOpen(false);
          onNavigateToTerritory(dpd, dpc, level);
        }}
      />

      <ExecutiveReportPrintModal
        isOpen={modals.isPrintReportOpen}
        onClose={() => {
          modals.setIsPrintReportOpen(false);
          modals.setPrintCustomMembers(null);
        }}
        members={members}
        session={session}
        customSelectedMembers={modals.printCustomMembers}
        initialReportType={modals.printInitialMode}
        customTitleContext={modals.printCustomTitle}
      />

      <StatusChangeModal
        isOpen={modals.isStatusModalOpen}
        onClose={modals.closeStatusModal}
        member={modals.selectedMember}
        session={session}
        onSaveStatus={onSaveStatus}
      />

      {modals.isAddModalOpen && (
        <AddMemberModal
          isOpen={modals.isAddModalOpen}
          onClose={() => modals.setIsAddModalOpen(false)}
          onAdd={onAddMember}
          existingMembers={members}
          session={session}
        />
      )}

      {modals.isEditModalOpen && modals.selectedMember && (
        <EditMemberModal
          isOpen={modals.isEditModalOpen}
          onClose={modals.closeEditModal}
          onSave={onEditMember}
          member={modals.selectedMember}
          existingMembers={members}
          session={session}
        />
      )}

      {modals.isCardModalOpen && modals.selectedMember && (
        <EKtaCardModal
          isOpen={modals.isCardModalOpen}
          member={modals.selectedMember}
          onClose={modals.closeCardModal}
          onOpenDppEktaModal={(m) => {
            modals.closeCardModal();
            if (onNavigateToDppEkta) {
              onNavigateToDppEkta(m);
            } else {
              modals.openDppEktaModal(m);
            }
          }}
        />
      )}

      {session?.role === 'SUPER_ADMIN' && (
        <RoleSwitcherModal
          isOpen={modals.isRoleModalOpen}
          onClose={() => modals.setIsRoleModalOpen(false)}
          currentSession={session}
          onSelectSession={onSelectSession}
        />
      )}

      <AuditTrailModal
        isOpen={modals.isAuditModalOpen}
        onClose={() => modals.setIsAuditModalOpen(false)}
        logs={auditLogs}
        session={session}
        onClearLogs={onClearAuditLogs}
        members={members}
        onOpenMemberDetail={(m) => modals.openDetailModal(m)}
        onNavigateToTerritory={(dpd, dpc, level) => {
          modals.setIsAuditModalOpen(false);
          onNavigateToTerritory(dpd, dpc, level);
        }}
      />

      <MemberDetailModal
        isOpen={modals.isDetailModalOpen}
        onClose={modals.closeDetailModal}
        member={modals.selectedMember}
        session={session}
        onUpdateMember={(updated) => {
          modals.setSelectedMember(updated);
          onEditMember(updated, updated.nik);
        }}
        onOpenEdit={(m) => {
          modals.openEditModal(m);
        }}
        onOpenStatusChange={(m) => {
          modals.openStatusModal(m);
        }}
        onOpenCardModal={(m) => {
          modals.openCardModal(m);
        }}
        onOpenDppEktaModal={(m) => {
          modals.closeDetailModal();
          if (onNavigateToDppEkta) {
            onNavigateToDppEkta(m);
          } else {
            modals.openDppEktaModal(m);
          }
        }}
      />

      <DeletionRequestModal
        isOpen={modals.isDeletionRequestOpen}
        onClose={modals.closeDeletionRequest}
        member={modals.deletionTargetMember}
        session={session}
        onSubmitRequest={onSubmitDeletionRequest}
      />

      <DeletionApprovalModal
        isOpen={modals.isDeletionApprovalOpen}
        onClose={() => modals.setIsDeletionApprovalOpen(false)}
        requests={deletionRequests}
        session={session}
        onApprove={onApproveDeletionRequest}
        onReject={onRejectDeletionRequest}
      />

      <ReferralHubModal
        isOpen={modals.isReferralHubOpen}
        onClose={() => modals.setIsReferralHubOpen(false)}
        session={session}
      />

      <DppEktaModal
        isOpen={modals.isDppEktaModalOpen}
        onClose={modals.closeDppEktaModal}
        members={members}
        initialMember={modals.dppEktaTargetMember}
        onMemberEktaUpdated={onMemberEktaUpdated}
      />

      {isInstallPwaOpen && onCloseInstallPwa && onTriggerInstall && (
        <InstallPwaModal
          isOpen={isInstallPwaOpen}
          onClose={onCloseInstallPwa}
          isInstallable={Boolean(isInstallable)}
          isInstalled={Boolean(isInstalled)}
          isIos={Boolean(isIos)}
          isAndroid={Boolean(isAndroid)}
          isInAppBrowser={Boolean(isInAppBrowser)}
          isQrInstallMode={Boolean(isQrInstallMode)}
          onTriggerInstall={onTriggerInstall}
        />
      )}

      {isSuperAdminInboxOpen && onCloseSuperAdminInbox && (
        <SuperAdminChatInboxModal
          isOpen={isSuperAdminInboxOpen}
          onClose={onCloseSuperAdminInbox}
          session={session}
        />
      )}
    </>
  );
};
