import { UserSession } from '../../types';
import { ChatContact, SupportMessage, SupportThread } from './types';

export function getInitials(name?: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'U';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function formatChatTime(isoString?: string | null): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function formatChatDateLabel(isoString?: string | null): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    const today = new Date();
    const dDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const tDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffDays = Math.round((tDay.getTime() - dDay.getTime()) / 86400000);
    if (diffDays === 0) return 'Hari ini';
    if (diffDays === 1) return 'Kemarin';
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric',
    });
  } catch {
    return '';
  }
}

export function formatThreadListTime(isoString?: string | null): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    const today = new Date();
    const sameDay =
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate();
    if (sameDay) {
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  KETUA_DPW: 'Ketua DPW',
  ADMIN_DPW: 'Admin DPW',
  PENGURUS_DPW: 'Pengurus DPW',
  KETUA_DPD: 'Ketua DPD',
  ADMIN_DPD: 'Admin DPD',
  PENGURUS_DPD: 'Pengurus DPD',
  KETUA_DPC: 'Ketua DPC',
  ADMIN_DPC: 'Admin DPC',
  PENGURUS_DPC: 'Pengurus DPC',
  KETUA_DPRT: 'Ketua DPRt',
  ADMIN_DPRT: 'Admin DPRt',
  PENGURUS_DPRT: 'Pengurus DPRt',
  ADMIN_INVENTORY: 'Admin Inventaris',
  WAKIL_BENDAHARA: 'Wakil Bendahara',
  KSN: 'KSN',
  ANGGOTA: 'Anggota',
};

export function formatRoleLabel(role?: string): string {
  const key = (role || '').trim().toUpperCase();
  if (!key) return 'Pengurus';
  return ROLE_LABELS[key] || key.replace(/_/g, ' ');
}

export function isMessageFromMe(msg: SupportMessage, session: UserSession): boolean {
  if (typeof msg.isMine === 'boolean') return msg.isMine;
  const sender = (msg.senderNik || '').trim().toLowerCase();
  if (!sender) return false;
  const myCandidates = [session.adminNik, session.username]
    .map((v) => (v || '').trim().toLowerCase())
    .filter(Boolean);
  return myCandidates.includes(sender);
}

export interface GroupedChatMessages {
  dateKey: string;
  label: string;
  items: SupportMessage[];
}

export function groupMessagesByDate(messages: SupportMessage[]): GroupedChatMessages[] {
  const groups: GroupedChatMessages[] = [];
  for (const msg of messages) {
    const label = formatChatDateLabel(msg.createdAt) || 'Hari ini';
    const d = msg.createdAt ? new Date(msg.createdAt) : new Date();
    const dateKey = Number.isNaN(d.getTime())
      ? label
      : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const last = groups[groups.length - 1];
    if (last && last.dateKey === dateKey) {
      last.items.push(msg);
    } else {
      groups.push({ dateKey, label, items: [msg] });
    }
  }
  return groups;
}

export function contactToDraftThread(contact: ChatContact): SupportThread {
  return {
    threadId: contact.threadId || contact.id,
    peerId: contact.id,
    peerNik: contact.nik || contact.id,
    peerName: contact.name,
    peerRole: contact.role,
    peerJabatan: contact.jabatan,
    peerDpd: contact.dpd || 'Sulawesi Utara',
    peerDpc: contact.dpc || null,
    peerDprt: contact.dprt || null,
    peerIsOnline: Boolean(contact.isOnline),
    peerLastSeenAt: contact.lastSeenAt || null,
    pengurusNik: contact.nik || contact.id,
    pengurusName: contact.name,
    pengurusRole: contact.role,
    pengurusDpd: contact.dpd || 'Sulawesi Utara',
    pengurusDpc: contact.dpc || null,
    pengurusDprt: contact.dprt || null,
    pengurusJabatan: contact.jabatan,
    recipientNik: contact.id,
    recipientName: contact.name,
    lastMessage: '',
    lastMessageTime: '',
    category: 'UMUM',
    unreadCount: 0,
  };
}

export function formatTerritorySubtitle(
  dpd?: string | null,
  dpc?: string | null,
  dprt?: string | null
): string {
  const parts = [dpd, dpc, dprt]
    .map((p) => (p || '').trim())
    .filter((p) => p && p.toUpperCase() !== 'ALL' && p !== '-');
  if (parts.length === 0) return 'DPW Sulut';
  return parts.join(' › ');
}
