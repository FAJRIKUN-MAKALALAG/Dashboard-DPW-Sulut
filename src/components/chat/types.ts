export type ChatCategory = 'UMUM' | 'NIK_DATA' | 'SK_KEPENGURUSAN' | 'EKTA_DPP' | 'KENDALA_SISTEM';

export interface ChatContact {
  id: string; // Canonical user key (memberNik / username / userId)
  userId?: string;
  nik?: string;
  username?: string;
  name: string;
  role: string;
  jabatan?: string;
  dpd?: string;
  dpc?: string | null;
  dprt?: string | null;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  threadId?: string;
}

export type AdminTargetOption = ChatContact;

export interface SupportMessage {
  id: string;
  threadId: string;
  senderNik: string;
  senderName: string;
  senderRole: string;
  senderDpd?: string;
  senderDpc?: string;
  senderDprt?: string;
  senderJabatan?: string;
  recipientRole: string;
  recipientNik?: string;
  recipientName?: string;
  category: ChatCategory;
  message: string;
  attachmentUrl?: string;
  isRead: boolean;
  isMine?: boolean;
  createdAt: string; // ISO string
}

export interface SupportThread {
  threadId: string;
  peerId: string;
  peerNik: string;
  peerName: string;
  peerRole: string;
  peerJabatan?: string;
  peerDpd?: string;
  peerDpc?: string | null;
  peerDprt?: string | null;
  peerIsOnline?: boolean;
  peerLastSeenAt?: string | null;
  lastMessageSenderNik?: string;
  // Kompatibilitas field lama
  pengurusNik?: string;
  pengurusName?: string;
  pengurusRole?: string;
  pengurusDpd?: string;
  pengurusDpc?: string | null;
  pengurusDprt?: string | null;
  pengurusJabatan?: string;
  recipientNik?: string;
  recipientName?: string;
  lastMessage: string;
  lastMessageTime: string;
  category: ChatCategory;
  unreadCount: number;
}

export interface SendMessagePayload {
  category?: ChatCategory;
  message: string;
  attachmentUrl?: string;
  threadId?: string;
  peerId?: string;
  recipientNik?: string;
  recipientName?: string;
}

export type SupportChatEvent =
  | { type: 'NEW_MESSAGE'; threadId: string }
  | { type: 'READ_UPDATE'; threadId: string }
  | { type: 'TYPING'; threadId: string; senderName: string; senderRole: string; senderNik?: string };
