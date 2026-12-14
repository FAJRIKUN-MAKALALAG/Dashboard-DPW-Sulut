import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  RefreshCw,
  ArrowLeft,
  Search,
  Lock,
  UserPlus,
  MessageSquare,
  Trash2,
  Loader2,
  Send,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { UserSession } from '../../types';
import { useDialog } from '../ui/AppDialogProvider';
import { ChatContact, SupportThread, SupportMessage } from './types';
import { supportChatService } from './supportChatService';
import { ChatMessageBubble } from './ChatMessageBubble';
import { ChatInputBox } from './ChatInputBox';
import { ChatPushToggleButton } from './ChatPushToggleButton';
import {
  contactToDraftThread,
  formatRoleLabel,
  formatTerritorySubtitle,
  formatThreadListTime,
  getInitials,
  groupMessagesByDate,
  isMessageFromMe,
} from './chatUtils';

interface SuperAdminChatInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
}

type SidebarMode = 'CHATS' | 'CONTACTS';
type ChatFilter = 'ALL' | 'UNREAD';

const ROLE_FILTERS: { id: string; label: string }[] = [
  { id: 'ALL', label: 'Semua' },
  { id: 'SUPER_ADMIN', label: 'Super Admin' },
  { id: 'DPW_DPD', label: 'DPW / DPD' },
  { id: 'DPC_DPRT', label: 'DPC / DPRt' },
  { id: 'KSN', label: 'KSN' },
  { id: 'OTHER', label: 'Lainnya' },
];

export const SuperAdminChatInboxModal: React.FC<SuperAdminChatInboxModalProps> = ({
  isOpen,
  onClose,
  session,
}) => {
  const { showConfirm, showAlert } = useDialog();
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('CHATS');
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);
  const deleteNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [chatFilter, setChatFilter] = useState<ChatFilter>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [selectedThread, setSelectedThread] = useState<SupportThread | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);

  const [isLoadingThreads, setIsLoadingThreads] = useState(false);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchThreads = async (showLoader = false) => {
    if (showLoader) setIsLoadingThreads(true);
    try {
      const data = await supportChatService.getThreads();
      setThreads(data);
      setSelectedThread((prev) => {
        if (!prev) return data.length > 0 ? data[0] : null;
        const updated = data.find(
          (t) =>
            t.threadId === prev.threadId ||
            (t.peerId && prev.peerId && t.peerId.toLowerCase() === prev.peerId.toLowerCase())
        );
        return updated ? { ...prev, ...updated } : prev;
      });
    } finally {
      if (showLoader) setIsLoadingThreads(false);
    }
  };

  const fetchMessagesForThread = async (thread: SupportThread, showLoader = false) => {
    if (showLoader) setIsLoadingMessages(true);
    try {
      const data = await supportChatService.getMessages({
        threadId: thread.threadId,
        peerId: thread.peerId || thread.pengurusNik,
      });
      setMessages(data);

      const hasUnreadFromPeer = data.some((m) => !isMessageFromMe(m, session) && !m.isRead);
      if (hasUnreadFromPeer) {
        await supportChatService.markAsRead(thread.threadId, thread.peerId || thread.pengurusNik);
        setThreads((prev) =>
          prev.map((t) => (t.threadId === thread.threadId ? { ...t, unreadCount: 0 } : t))
        );
      }
    } catch {
      if (showLoader) setMessages([]);
    } finally {
      if (showLoader) setIsLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    fetchThreads(threads.length === 0);

    const interval = setInterval(() => fetchThreads(false), 5000);
    const unsubscribe = supportChatService.subscribe((event) => {
      if (event.type === 'NEW_MESSAGE') {
        fetchThreads(false);
        if (selectedThread && event.threadId === selectedThread.threadId) {
          setIsPeerTyping(false);
          fetchMessagesForThread(selectedThread, false);
        }
      } else if (
        event.type === 'TYPING' &&
        selectedThread &&
        event.threadId === selectedThread.threadId &&
        event.senderNik?.toLowerCase() !== (session.adminNik || session.username || '').toLowerCase()
      ) {
        setIsPeerTyping(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsPeerTyping(false), 3000);
      }
    });

    return () => {
      clearInterval(interval);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      unsubscribe();
    };
  }, [isOpen, selectedThread?.threadId, selectedThread?.peerId]);

  useEffect(() => {
    if (!isOpen || !selectedThread) return;
    setMessages([]);
    fetchMessagesForThread(selectedThread, true);
    const msgInterval = setInterval(() => {
      fetchMessagesForThread(selectedThread, false);
    }, 4500);
    return () => clearInterval(msgInterval);
  }, [isOpen, selectedThread?.threadId, selectedThread?.peerId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedThread?.threadId]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = searchQuery.trim();
    const shouldQueryContacts = sidebarMode === 'CONTACTS' || trimmed.length >= 2;
    if (!shouldQueryContacts) {
      setContacts([]);
      return;
    }

    let cancelled = false;
    setIsLoadingContacts(true);
    const timer = setTimeout(async () => {
      try {
        const res = await supportChatService.getContacts({
          q: trimmed,
          role: sidebarMode === 'CONTACTS' ? roleFilter : 'ALL',
          limit: sidebarMode === 'CONTACTS' ? 60 : 20,
        });
        if (!cancelled) setContacts(res);
      } catch {
        if (!cancelled) setContacts([]);
      } finally {
        if (!cancelled) setIsLoadingContacts(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, sidebarMode, searchQuery, roleFilter]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const totalUnread = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0),
    [threads]
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (chatFilter === 'UNREAD' && (t.unreadCount || 0) <= 0) return false;
      if (!q) return true;
      const fields = [
        t.peerName || t.pengurusName,
        t.peerNik || t.pengurusNik,
        t.peerRole || t.pengurusRole,
        t.peerJabatan || t.pengurusJabatan,
        t.peerDpd || t.pengurusDpd,
        t.peerDpc || t.pengurusDpc,
        t.peerDprt || t.pengurusDprt,
        t.lastMessage,
      ];
      return fields.some((f) => (f || '').toLowerCase().includes(q));
    });
  }, [threads, chatFilter, searchQuery]);

  const newContactsFromSearch = useMemo(() => {
    const existingKeys = new Set(
      threads.flatMap((t) =>
        [t.peerId, t.peerNik, t.threadId]
          .filter(Boolean)
          .map((v) => String(v).toLowerCase())
      )
    );
    return contacts.filter(
      (c) =>
        !existingKeys.has(c.id.toLowerCase()) &&
        !(c.nik && existingKeys.has(c.nik.toLowerCase())) &&
        !(c.threadId && existingKeys.has(c.threadId.toLowerCase()))
    );
  }, [contacts, threads]);

  const groupedMessages = useMemo(() => groupMessagesByDate(messages), [messages]);

  const handleSelectContact = (contact: ChatContact) => {
    const existing = threads.find(
      (t) =>
        t.threadId === contact.threadId ||
        t.peerId?.toLowerCase() === contact.id.toLowerCase() ||
        (contact.nik && t.peerNik?.toLowerCase() === contact.nik.toLowerCase())
    );
    const nextThread = existing || contactToDraftThread(contact);
    setSelectedThread(nextThread);
    setIsMobileDetailOpen(true);
    setSidebarMode('CHATS');
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedThread || isSending) return;
    const peerId = selectedThread.peerId || selectedThread.pengurusNik || '';
    setIsSending(true);
    try {
      const newMsg = await supportChatService.sendMessage(
        {
          message: text,
          peerId,
          recipientNik: peerId,
          recipientName: selectedThread.peerName || selectedThread.pengurusName,
          threadId: selectedThread.threadId,
        },
        session,
        selectedThread.threadId
      );

      setMessages((prev) => (prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]));

      const updatedThread: SupportThread = {
        ...selectedThread,
        threadId: newMsg.threadId || selectedThread.threadId,
        lastMessage: newMsg.message,
        lastMessageSenderNik: newMsg.senderNik,
        lastMessageTime: newMsg.createdAt || new Date().toISOString(),
      };
      setSelectedThread(updatedThread);

      setThreads((prev) => {
        const idx = prev.findIndex(
          (t) =>
            t.threadId === updatedThread.threadId ||
            (t.peerId && peerId && t.peerId.toLowerCase() === peerId.toLowerCase())
        );
        if (idx >= 0) {
          const clone = [...prev];
          clone[idx] = { ...clone[idx], ...updatedThread };
          return clone.sort((a, b) =>
            (b.lastMessageTime || '').localeCompare(a.lastMessageTime || '')
          );
        }
        return [updatedThread, ...prev];
      });
    } catch (err: any) {
      await showAlert({
        variant: 'danger',
        title: 'Gagal Mengirim Pesan',
        message: err?.message || 'Pesan tidak dapat dikirim saat ini. Silakan coba lagi.',
      });
    } finally {
      setIsSending(false);
    }
  };

  const triggerDeleteNotice = (msg: string) => {
    setDeleteNotice(msg);
    if (deleteNoticeTimerRef.current) clearTimeout(deleteNoticeTimerRef.current);
    deleteNoticeTimerRef.current = setTimeout(() => {
      setDeleteNotice(null);
    }, 3500);
  };

  useEffect(() => {
    return () => {
      if (deleteNoticeTimerRef.current) clearTimeout(deleteNoticeTimerRef.current);
    };
  }, []);

  const handleDeleteMessage = async (msgId: string) => {
    if (!selectedThread) return;
    const targetMsg = messages.find((m) => m.id === msgId);
    const snippet = targetMsg?.message
      ? targetMsg.message.length > 100
        ? `${targetMsg.message.slice(0, 100)}...`
        : targetMsg.message
      : undefined;

    const confirmed = await showConfirm({
      variant: 'danger',
      title: 'Hapus Pesan?',
      message: 'Apakah Anda yakin ingin menghapus pesan ini secara permanen?',
      detail: snippet,
      confirmText: 'Ya, Hapus Pesan',
      cancelText: 'Batal',
    });
    if (!confirmed) return;

    try {
      await supportChatService.deleteMessage(msgId, selectedThread.threadId);
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
      fetchThreads(false);
      triggerDeleteNotice('Pesan berhasil dihapus.');
    } catch (err: any) {
      await showAlert({
        variant: 'danger',
        title: 'Gagal Menghapus Pesan',
        message: err?.message || 'Terjadi kesalahan saat menghapus pesan.',
      });
    }
  };

  const handleDeleteEntireThread = async () => {
    if (!selectedThread) return;
    const peerLabel = selectedThread.peerName || selectedThread.pengurusName || 'pengguna ini';
    const confirmed = await showConfirm({
      variant: 'danger',
      title: 'Hapus Seluruh Percakapan?',
      message: `Seluruh riwayat chat pribadi Anda dengan ${peerLabel} akan dihapus permanen dan tidak dapat dikembalikan.`,
      detail: `${peerLabel} · ${messages.length} pesan`,
      confirmText: 'Ya, Hapus Semua',
      cancelText: 'Batal',
    });
    if (!confirmed) return;

    try {
      await supportChatService.deleteThread(
        selectedThread.threadId,
        selectedThread.peerId || selectedThread.pengurusNik
      );
      setSelectedThread(null);
      setMessages([]);
      setIsMobileDetailOpen(false);
      fetchThreads(true);
      triggerDeleteNotice(`Seluruh percakapan dengan ${peerLabel} berhasil dihapus.`);
    } catch (err: any) {
      await showAlert({
        variant: 'danger',
        title: 'Gagal Menghapus Percakapan',
        message: err?.message || 'Terjadi kesalahan saat menghapus riwayat percakapan.',
      });
    }
  };

  if (!isOpen) return null;

  const activeName = selectedThread?.peerName || selectedThread?.pengurusName || 'Pengguna';
  const activeRole = selectedThread?.peerRole || selectedThread?.pengurusRole;
  const activeTerritory = formatTerritorySubtitle(
    selectedThread?.peerDpd || selectedThread?.pengurusDpd,
    selectedThread?.peerDpc ?? selectedThread?.pengurusDpc,
    selectedThread?.peerDprt ?? selectedThread?.pengurusDprt
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex justify-end bg-slate-950/35 dark:bg-slate-950/60 animate-backdrop-fade"
    >
      {/* Right-Side Slide-Over Drawer */}
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[460px] md:w-[700px] lg:w-[780px] xl:w-[820px] max-w-full h-dvh bg-white dark:bg-slate-900 border-l border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-drawer-slide"
      >
        {/* Top Drawer Header (disembunyikan di mobile saat buka chat agar tidak double header) */}
        <div
          className={`shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 ${
            isMobileDetailOpen ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="h-0.5 bg-gradient-to-r from-[#1A3282] via-[#21409A] to-[#FDB813]" />
          <div className="pt-safe-ios md:hidden" />
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#1A3282] text-[#FFDD00] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Pesan
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    <span>1-on-1 Privat</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Akun {session.adminName} · Terisolasi per pengguna
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <ChatPushToggleButton />
              <button
                type="button"
                onClick={() => fetchThreads(true)}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation"
                title="Segarkan percakapan"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingThreads ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation"
                title="Tutup panel chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Alert Banner Feedback Penghapusan */}
        {deleteNotice && (
          <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/70 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-2 shrink-0 animate-in fade-in duration-150">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{deleteNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setDeleteNotice(null)}
              className="p-0.5 rounded hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Body 2-Kolom Responsif */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Kolom Kiri: Daftar Percakapan & Pencarian Kontak */}
          <div
            className={`w-full md:w-[280px] lg:w-[300px] border-r border-slate-200/80 dark:border-slate-800 flex flex-col bg-white dark:bg-slate-900 shrink-0 ${
              isMobileDetailOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-3 space-y-2.5 border-b border-slate-100 dark:border-slate-800/80">
              {/* Segmented Tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setSidebarMode('CHATS')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    sidebarMode === 'CHATS'
                      ? 'bg-white dark:bg-slate-900 text-[#1A3282] dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span>Percakapan</span>
                  {totalUnread > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {totalUnread}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarMode('CONTACTS')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    sidebarMode === 'CONTACTS'
                      ? 'bg-white dark:bg-slate-900 text-[#1A3282] dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Chat Baru</span>
                </button>
              </div>

              {/* Search Input Clean */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    sidebarMode === 'CONTACTS'
                      ? 'Cari nama, NIK, jabatan, DPD...'
                      : 'Cari chat atau kontak baru...'
                  }
                  className="w-full pl-8 pr-8 py-2 text-base sm:text-xs bg-slate-100/80 dark:bg-slate-800/70 border border-transparent focus:border-[#1A3282]/40 focus:bg-white dark:focus:bg-slate-900 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1A3282]/15 transition-all touch-manipulation"
                />
                {isLoadingContacts ? (
                  <Loader2 className="w-3.5 h-3.5 text-[#1A3282] dark:text-blue-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                ) : (
                  searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      aria-label="Hapus pencarian"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )
                )}
              </div>

              {/* Filter Chips */}
              {sidebarMode === 'CHATS' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setChatFilter('ALL')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      chatFilter === 'ALL'
                        ? 'bg-[#1A3282] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                    }`}
                  >
                    Semua ({threads.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatFilter('UNREAD')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      chatFilter === 'UNREAD'
                        ? 'bg-[#1A3282] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                    }`}
                  >
                    Belum Dibaca {totalUnread > 0 ? `(${totalUnread})` : ''}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {ROLE_FILTERS.map((rf) => (
                    <button
                      key={rf.id}
                      type="button"
                      onClick={() => setRoleFilter(rf.id)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0 transition-colors cursor-pointer ${
                        roleFilter === rf.id
                          ? 'bg-[#1A3282] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                      }`}
                    >
                      {rf.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* List Percakapan / Kontak */}
            <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 pb-safe-page">
              {sidebarMode === 'CHATS' ? (
                <>
                  {isLoadingThreads && threads.length === 0 ? (
                    <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin text-[#1A3282]" />
                      <span>Memuat percakapan...</span>
                    </div>
                  ) : filteredThreads.length === 0 && newContactsFromSearch.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {searchQuery
                          ? 'Tidak ada percakapan atau akun yang cocok.'
                          : chatFilter === 'UNREAD'
                          ? 'Semua pesan sudah dibaca.'
                          : 'Belum ada percakapan pribadi untuk akun Anda.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSidebarMode('CONTACTS')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1A3282] text-white text-xs font-semibold hover:bg-[#152868] transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#FDB813]" />
                        <span>Cari &amp; Chat User</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {filteredThreads.map((t) => {
                        const tName = t.peerName || t.pengurusName || 'Pengguna';
                        const isSelected =
                          selectedThread?.threadId === t.threadId ||
                          (selectedThread?.peerId &&
                            t.peerId &&
                            selectedThread.peerId.toLowerCase() === t.peerId.toLowerCase());
                        const lastFromMe =
                          Boolean(t.lastMessageSenderNik) &&
                          [session.adminNik, session.username]
                            .filter(Boolean)
                            .some(
                              (v) =>
                                String(v).trim().toLowerCase() ===
                                String(t.lastMessageSenderNik).trim().toLowerCase()
                            );

                        return (
                          <button
                            key={t.threadId}
                            type="button"
                            onClick={() => {
                              setSelectedThread(t);
                              setIsMobileDetailOpen(true);
                            }}
                            className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer flex items-center gap-3 touch-manipulation ${
                              isSelected
                                ? 'bg-[#1A3282]/[0.08] dark:bg-blue-500/15'
                                : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <div className="relative shrink-0">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1A3282] to-[#21409A] text-white flex items-center justify-center font-bold text-xs">
                                {getInitials(tName)}
                              </div>
                              {t.peerIsOnline && (
                                <span
                                  className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
                                  title="Online"
                                />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {tName}
                                </span>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {formatThreadListTime(t.lastMessageTime)}
                                </span>
                              </div>

                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {formatRoleLabel(t.peerRole || t.pengurusRole)} ·{' '}
                                {formatTerritorySubtitle(
                                  t.peerDpd || t.pengurusDpd,
                                  t.peerDpc ?? t.pengurusDpc,
                                  t.peerDprt ?? t.pengurusDprt
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-2 mt-0.5">
                                <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                                  {lastFromMe ? 'Anda: ' : ''}
                                  {t.lastMessage}
                                </p>
                                {t.unreadCount > 0 && (
                                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                                    {t.unreadCount}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      {newContactsFromSearch.length > 0 && (
                        <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800">
                          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Mulai Chat Baru ({newContactsFromSearch.length})
                          </div>
                          {newContactsFromSearch.map((c) => (
                            <button
                              key={`quick-${c.id}`}
                              type="button"
                              onClick={() => handleSelectContact(c)}
                              className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 cursor-pointer transition-colors"
                            >
                              <div className="relative shrink-0">
                                <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 text-[#1A3282] dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                                  {getInitials(c.name)}
                                </div>
                                {c.isOnline && (
                                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {c.name}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                  {formatRoleLabel(c.role)} ·{' '}
                                  {formatTerritorySubtitle(c.dpd, c.dpc, c.dprt)}
                                </div>
                              </div>
                              <span className="text-[11px] font-semibold text-[#1A3282] dark:text-amber-300 shrink-0">
                                Chat
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  {isLoadingContacts && contacts.length === 0 ? (
                    <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin text-[#1A3282]" />
                      <span>Mencari user aktif...</span>
                    </div>
                  ) : contacts.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Tidak ada user aktif yang cocok.
                    </div>
                  ) : (
                    contacts.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectContact(c)}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors cursor-pointer flex items-center gap-3 touch-manipulation"
                      >
                        <div className="relative shrink-0">
                          <div className="w-10 h-10 rounded-full bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center font-bold text-xs">
                            {getInitials(c.name)}
                          </div>
                          {c.isOnline && (
                            <span
                              className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
                              title="Online"
                            />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {c.name}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#1A3282] dark:text-blue-300 font-semibold shrink-0">
                              {formatRoleLabel(c.role)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                            {c.jabatan || formatRoleLabel(c.role)}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            {formatTerritorySubtitle(c.dpd, c.dpc, c.dprt)} ·{' '}
                            {c.nik || c.username}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Ruang Chat Aktif */}
          <div
            className={`flex-1 flex flex-col bg-[#F8FAFC] dark:bg-slate-950/60 min-w-0 min-h-0 ${
              !isMobileDetailOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            {selectedThread ? (
              <>
                {/* Header Room Chat */}
                <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                  <div className="pt-safe-ios md:hidden" />
                  <div className="px-3.5 py-2.5 sm:px-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setIsMobileDetailOpen(false)}
                        className="md:hidden p-1.5 -ml-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 touch-manipulation"
                        title="Kembali ke daftar"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>

                      <div className="relative shrink-0">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#1A3282] to-[#21409A] text-white font-bold text-xs flex items-center justify-center">
                          {getInitials(activeName)}
                        </div>
                        {selectedThread.peerIsOnline && (
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {activeName}
                          </h4>
                          <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-[#1A3282] dark:text-blue-300 font-semibold shrink-0">
                            {formatRoleLabel(activeRole)}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                          <span className="truncate">{activeTerritory}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium shrink-0">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{selectedThread.peerIsOnline ? 'Online' : 'Privat'}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {messages.length > 0 && (
                        <button
                          type="button"
                          onClick={handleDeleteEntireThread}
                          className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 touch-manipulation"
                          title="Hapus seluruh riwayat chat ini"
                        >
                          <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                          <span className="hidden sm:inline">Hapus</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onClose}
                        className="md:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer touch-manipulation"
                        title="Tutup panel chat"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Kanvas Pesan */}
                <div className="flex-1 px-3.5 py-3 sm:px-5 sm:py-4 overflow-y-auto">
                  {isLoadingMessages ? (
                    <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin text-[#1A3282]" />
                      <span>Memuat percakapan...</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 text-[#1A3282] dark:text-blue-300 flex items-center justify-center border border-slate-200/80 dark:border-slate-800 shadow-2xs">
                        <Send className="w-5 h-5" />
                      </div>
                      <div className="space-y-1 max-w-xs">
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                          Chat Pribadi ke {activeName}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Percakapan ini hanya terlihat oleh Anda dan {activeName}. Super Admin lain tidak memiliki akses.
                        </p>
                      </div>
                    </div>
                  ) : (
                    groupedMessages.map((group) => (
                      <div key={group.dateKey}>
                        <div className="flex justify-center my-3">
                          <span className="px-3 py-0.5 rounded-full text-[10px] font-semibold bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70 shadow-2xs">
                            {group.label}
                          </span>
                        </div>
                        {group.items.map((msg) => (
                          <ChatMessageBubble
                            key={msg.id}
                            message={msg}
                            isMyMessage={isMessageFromMe(msg, session)}
                            canDelete={true}
                            onDelete={handleDeleteMessage}
                          />
                        ))}
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Indikator Mengetik */}
                {isPeerTyping && (
                  <div className="flex items-center gap-2 px-4 py-1.5 bg-white/90 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 text-[11px] text-[#1A3282] dark:text-blue-300 font-medium">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1A3282] dark:bg-blue-400 animate-bounce [animation-delay:0s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1A3282] dark:bg-blue-400 animate-bounce [animation-delay:0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1A3282] dark:bg-blue-400 animate-bounce [animation-delay:0.3s]" />
                    </div>
                    <span>{activeName} sedang mengetik...</span>
                  </div>
                )}

                <ChatInputBox
                  onSendMessage={(text) => handleSendMessage(text)}
                  onTyping={() =>
                    selectedThread &&
                    supportChatService.sendTyping(
                      selectedThread.threadId,
                      session.adminName,
                      session.role,
                      session.adminNik || session.username
                    )
                  }
                  disabled={isSending}
                  placeholder={`Tulis pesan ke ${activeName}...`}
                  showCategoryPicker={false}
                />
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-[#1A3282] dark:text-blue-300 shadow-2xs">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-xs">
                  <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    Pesan Pribadi Super Admin
                  </h4>
                  <p className="text-xs leading-relaxed">
                    Pilih percakapan di kiri atau buka <strong>Chat Baru</strong> untuk mencari &amp; menghubungi siapa saja.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarMode('CONTACTS')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1A3282] text-white text-xs font-semibold hover:bg-[#152868] transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#FDB813]" />
                  <span>Mulai Chat Baru</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
