import { apiFetch } from '../../services/http';
import { UserSession } from '../../types';
import {
  ChatContact,
  SendMessagePayload,
  SupportChatEvent,
  SupportMessage,
  SupportThread,
} from './types';

const CHAT_CHANNEL_NAME = 'nasdem_support_chat_channel_v2';

// Bersihkan legacy localStorage key lama agar percakapan antar akun tidak pernah bocor di browser yang sama
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('nasdem_support_chat_messages_v1');
  } catch {
    /* abaikan */
  }
}

let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  try {
    broadcastChannel = new BroadcastChannel(CHAT_CHANNEL_NAME);
  } catch {
    broadcastChannel = null;
  }
}

const notifyRealtimeUpdate = (data: SupportChatEvent) => {
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage(data);
    } catch {
      /* abaikan */
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nasdem_chat_event', { detail: data }));
  }
};

export const supportChatService = {
  /**
   * Mengambil daftar kontak yang dapat diajak chat oleh user yang sedang login.
   * Super Admin dapat mencari seluruh user aktif berdasarkan nama/NIK/username/jabatan/wilayah.
   */
  async getContacts(params?: {
    q?: string;
    role?: string;
    dpd?: string;
    limit?: number;
  }): Promise<ChatContact[]> {
    const query: Record<string, string | number> = {};
    if (params?.q?.trim()) query.q = params.q.trim();
    if (params?.role && params.role !== 'ALL') query.role = params.role;
    if (params?.dpd && params.dpd !== 'ALL') query.dpd = params.dpd;
    if (params?.limit) query.limit = params.limit;

    const data = await apiFetch<ChatContact[]>('/support/contacts', { query });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Mengambil daftar Admin DPW / Super Admin individual untuk user non-Super Admin.
   */
  async getSupportAdmins(q?: string): Promise<ChatContact[]> {
    return this.getContacts({ q });
  },

  /**
   * Mengambil daftar percakapan 1-on-1 KHUSUS milik user yang sedang login.
   */
  async getThreads(): Promise<SupportThread[]> {
    try {
      const data = await apiFetch<SupportThread[]>('/support/threads');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  /**
   * Mengambil riwayat pesan 1-on-1 untuk thread atau peer tertentu (strict privacy dari server).
   */
  async getMessages(
    threadIdOrParams: string | { threadId?: string; peerId?: string }
  ): Promise<SupportMessage[]> {
    const query: Record<string, string> = {};
    if (typeof threadIdOrParams === 'string') {
      if (threadIdOrParams) query.thread_id = threadIdOrParams;
    } else {
      if (threadIdOrParams.threadId) query.thread_id = threadIdOrParams.threadId;
      if (threadIdOrParams.peerId) query.peer_id = threadIdOrParams.peerId;
    }

    const data = await apiFetch<SupportMessage[]>('/support/messages', { query });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Mengirim pesan pribadi 1-on-1 ke satu penerima spesifik.
   */
  async sendMessage(
    payload: SendMessagePayload,
    _session: UserSession,
    targetThreadId?: string
  ): Promise<SupportMessage> {
    const peerId = (payload.peerId || payload.recipientNik || '').trim();
    const effectiveThreadId = (targetThreadId || payload.threadId || '').trim();

    const resultMsg = await apiFetch<SupportMessage>('/support/messages', {
      method: 'POST',
      body: {
        peerId: peerId || undefined,
        recipientNik: peerId || undefined,
        recipientName: payload.recipientName,
        threadId: effectiveThreadId || undefined,
        category: payload.category || 'UMUM',
        message: payload.message.trim(),
        attachmentUrl: payload.attachmentUrl,
      },
    });

    notifyRealtimeUpdate({
      type: 'NEW_MESSAGE',
      threadId: resultMsg.threadId || effectiveThreadId,
    });
    return resultMsg;
  },

  /**
   * Menandai pesan masuk di room 1-on-1 telah dibaca.
   */
  async markAsRead(threadId: string, peerId?: string): Promise<void> {
    try {
      await apiFetch('/support/read', {
        method: 'POST',
        body: {
          thread_id: threadId,
          peer_id: peerId,
        },
      });
      notifyRealtimeUpdate({ type: 'READ_UPDATE', threadId });
    } catch {
      /* abaikan error read status */
    }
  },

  /**
   * Menghapus 1 pesan tertentu dalam percakapan milik Super Admin itu sendiri.
   */
  async deleteMessage(messageId: string, threadId: string): Promise<boolean> {
    await apiFetch(`/support/messages/${messageId}`, {
      method: 'DELETE',
    });
    notifyRealtimeUpdate({ type: 'NEW_MESSAGE', threadId });
    return true;
  },

  /**
   * Menghapus seluruh riwayat percakapan 1-on-1 milik Super Admin itu sendiri.
   */
  async deleteThread(threadId: string, peerId?: string): Promise<boolean> {
    const query: Record<string, string> = {};
    if (threadId) query.thread_id = threadId;
    if (peerId) query.peer_id = peerId;

    await apiFetch('/support/threads', {
      method: 'DELETE',
      query,
    });
    notifyRealtimeUpdate({ type: 'NEW_MESSAGE', threadId });
    return true;
  },

  /**
   * Mengirim indikator sedang mengetik ke tab lain pada thread 1-on-1 yang sama.
   */
  sendTyping(threadId: string, senderName: string, senderRole: string, senderNik?: string): void {
    if (!threadId) return;
    notifyRealtimeUpdate({
      type: 'TYPING',
      threadId,
      senderName,
      senderRole,
      senderNik,
    });
  },

  /**
   * Berlangganan event real-time (pesan baru / status baca / sedang mengetik) lintas tab.
   */
  subscribe(callback: (event: SupportChatEvent) => void): () => void {
    const handleCustom = (e: Event) => {
      const detail = (e as CustomEvent<SupportChatEvent>).detail;
      if (detail) callback(detail);
    };

    const handleBroadcast = (e: MessageEvent<SupportChatEvent>) => {
      if (e?.data) callback(e.data);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('nasdem_chat_event', handleCustom);
    }
    if (broadcastChannel) {
      broadcastChannel.addEventListener('message', handleBroadcast);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('nasdem_chat_event', handleCustom);
      }
      if (broadcastChannel) {
        broadcastChannel.removeEventListener('message', handleBroadcast);
      }
    };
  },
};
