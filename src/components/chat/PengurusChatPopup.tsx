import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  MessageSquare,
  RefreshCw,
  ArrowLeft,
  Search,
  Lock,
  Loader2,
  Send,
  Shield,
} from 'lucide-react';
import { UserSession } from '../../types';
import { useDialog } from '../ui/AppDialogProvider';
import { ChatContact, SupportMessage, ChatCategory, SupportThread } from './types';
import { supportChatService } from './supportChatService';
import { ChatMessageBubble } from './ChatMessageBubble';
import { ChatInputBox } from './ChatInputBox';
import { ChatPushToggleButton } from './ChatPushToggleButton';
import {
  contactToDraftThread,
  formatRoleLabel,
  formatThreadListTime,
  getInitials,
  groupMessagesByDate,
  isMessageFromMe,
} from './chatUtils';

interface PengurusChatPopupProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
}

export const PengurusChatPopup: React.FC<PengurusChatPopupProps> = ({
  isOpen,
  onClose,
  session,
}) => {
  const { showAlert } = useDialog();
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [selectedThread, setSelectedThread] = useState<SupportThread | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [otherTypingName, setOtherTypingName] = useState('');
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mergedItems = useMemo(() => {
    const byKey = new Map<string, SupportThread>();

    for (const t of threads) {
      const k = (t.peerId || t.peerNik || t.threadId).toLowerCase();
      byKey.set(k, t);
    }

    for (const c of contacts) {
      const k = c.id.toLowerCase();
      const existing = byKey.get(k);
      if (existing) {
        byKey.set(k, {
          ...existing,
          peerIsOnline: Boolean(c.isOnline || existing.peerIsOnline),
          peerJabatan: existing.peerJabatan || c.jabatan,
        });
      } else {
        byKey.set(k, contactToDraftThread(c));
      }
    }

    const list = Array.from(byKey.values());
    list.sort((a, b) => {
      if ((a.unreadCount || 0) !== (b.unreadCount || 0)) {
        return (b.unreadCount || 0) - (a.unreadCount || 0);
      }
      if (a.lastMessageTime && b.lastMessageTime) {
        return b.lastMessageTime.localeCompare(a.lastMessageTime);
      }
      if (a.lastMessageTime) return -1;
      if (b.lastMessageTime) return 1;
      if (Boolean(a.peerIsOnline) !== Boolean(b.peerIsOnline)) {
        return a.peerIsOnline ? -1 : 1;
      }
      return (a.peerName || '').localeCompare(b.peerName || '');
    });

    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((it) =>
      [it.peerName, it.peerJabatan, it.peerRole, it.lastMessage]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [threads, contacts, searchQuery]);

  const loadSidebarData = async (showLoader = false) => {
    if (showLoader) setIsLoadingContacts(true);
    try {
      const [threadList, adminList] = await Promise.all([
        supportChatService.getThreads(),
        supportChatService.getSupportAdmins().catch(() => []),
      ]);
      setThreads(threadList);
      setContacts(adminList);

      setSelectedThread((prev) => {
        if (prev) {
          const match = threadList.find(
            (t) =>
              t.threadId === prev.threadId ||
              (t.peerId && prev.peerId && t.peerId.toLowerCase() === prev.peerId.toLowerCase())
          );
          return match ? { ...prev, ...match } : prev;
        }
        const unreadThread = threadList.find((t) => t.unreadCount > 0);
        if (unreadThread) return unreadThread;
        if (threadList.length > 0) return threadList[0];
        if (adminList.length > 0) return contactToDraftThread(adminList[0]);
        return null;
      });
    } finally {
      if (showLoader) setIsLoadingContacts(false);
    }
  };

  const fetchMessages = async (thread: SupportThread, showLoader = false) => {
    if (showLoader) setIsLoadingMessages(true);
    try {
      const data = await supportChatService.getMessages({
        threadId: thread.threadId,
        peerId: thread.peerId || thread.peerNik,
      });
      setMessages(data);

      const hasUnread = data.some((m) => !isMessageFromMe(m, session) && !m.isRead);
      if (hasUnread) {
        await supportChatService.markAsRead(thread.threadId, thread.peerId || thread.peerNik);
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
    loadSidebarData(threads.length === 0 && contacts.length === 0);

    const interval = setInterval(() => loadSidebarData(false), 6000);
    const unsubscribe = supportChatService.subscribe((event) => {
      if (event.type === 'NEW_MESSAGE') {
        loadSidebarData(false);
        if (selectedThread && event.threadId === selectedThread.threadId) {
          setIsOtherTyping(false);
          fetchMessages(selectedThread, false);
        }
      } else if (
        event.type === 'TYPING' &&
        selectedThread &&
        event.threadId === selectedThread.threadId &&
        event.senderNik?.toLowerCase() !== (session.adminNik || session.username || '').toLowerCase()
      ) {
        setIsOtherTyping(true);
        setOtherTypingName(event.senderName || selectedThread.peerName || 'Admin');
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsOtherTyping(false), 3000);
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
    fetchMessages(selectedThread, true);
    const interval = setInterval(() => fetchMessages(selectedThread, false), 4500);
    return () => clearInterval(interval);
  }, [isOpen, selectedThread?.threadId, selectedThread?.peerId]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const groupedMessages = useMemo(() => groupMessagesByDate(messages), [messages]);
  const totalUnread = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0),
    [threads]
  );

  const handleSendMessage = async (text: string, category: ChatCategory) => {
    if (!selectedThread || isSending) return;
    const peerId = selectedThread.peerId || selectedThread.peerNik || '';
    setIsSending(true);
    try {
      const newMsg = await supportChatService.sendMessage(
        {
          message: text,
          category,
          peerId,
          recipientNik: peerId,
          recipientName: selectedThread.peerName,
          threadId: selectedThread.threadId,
        },
        session,
        selectedThread.threadId
      );
      setMessages((prev) => (prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]));

      const updated: SupportThread = {
        ...selectedThread,
        threadId: newMsg.threadId || selectedThread.threadId,
        lastMessage: newMsg.message,
        lastMessageSenderNik: newMsg.senderNik,
        lastMessageTime: newMsg.createdAt || new Date().toISOString(),
        category,
      };
      setSelectedThread(updated);
      setThreads((prev) => {
        const idx = prev.findIndex(
          (t) =>
            t.threadId === updated.threadId ||
            (t.peerId && peerId && t.peerId.toLowerCase() === peerId.toLowerCase())
        );
        if (idx >= 0) {
          const clone = [...prev];
          clone[idx] = { ...clone[idx], ...updated };
          return clone;
        }
        return [updated, ...prev];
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

  if (!isOpen) return null;

  const activeName = selectedThread?.peerName || 'Admin DPW';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex justify-end bg-slate-950/35 dark:bg-slate-950/60 animate-backdrop-fade"
    >
      {/* Right-Side Slide-Over Drawer */}
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[460px] md:w-[680px] lg:w-[740px] max-w-full h-dvh bg-white dark:bg-slate-900 border-l border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-drawer-slide"
      >
        {/* Top Drawer Header (disembunyikan di mobile saat chat dibuka) */}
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
                    Chat DPW
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    <span>Privat 1-on-1</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Pesan langsung hanya terlihat oleh Anda dan Admin tujuan
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <ChatPushToggleButton />
              <button
                type="button"
                onClick={() => {
                  loadSidebarData(true);
                  if (selectedThread) fetchMessages(selectedThread, false);
                }}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation"
                title="Perbarui"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingContacts ? 'animate-spin' : ''}`} />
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

        {/* Body Split */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Sidebar Kontak Admin & Percakapan */}
          <div
            className={`w-full md:w-[270px] lg:w-[290px] border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 ${
              isMobileDetailOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-3 border-b border-slate-100 dark:border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kontak &amp; Percakapan
                </span>
                {totalUnread > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                    {totalUnread} baru
                  </span>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau jabatan admin..."
                  className="w-full pl-8 pr-7 py-2 text-base sm:text-xs bg-slate-100/80 dark:bg-slate-800/70 border border-transparent focus:border-[#1A3282]/40 focus:bg-white dark:focus:bg-slate-900 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1A3282]/15 transition-all touch-manipulation"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-0.5 text-slate-400 hover:text-slate-600 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 pb-safe-page">
              {isLoadingContacts && mergedItems.length === 0 ? (
                <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin text-[#1A3282]" />
                  <span>Memuat kontak...</span>
                </div>
              ) : mergedItems.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  {searchQuery
                    ? 'Tidak ada admin atau percakapan yang cocok.'
                    : 'Belum ada kontak admin aktif tersedia.'}
                </div>
              ) : (
                mergedItems.map((item) => {
                  const isSelected =
                    selectedThread?.threadId === item.threadId ||
                    (selectedThread?.peerId &&
                      item.peerId &&
                      selectedThread.peerId.toLowerCase() === item.peerId.toLowerCase());

                  return (
                    <button
                      key={item.peerId || item.threadId}
                      type="button"
                      onClick={() => {
                        setSelectedThread(item);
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
                          {getInitials(item.peerName)}
                        </div>
                        {item.peerIsOnline && (
                          <span
                            className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
                            title="Online"
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.peerName}
                          </span>
                          {item.lastMessageTime && (
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatThreadListTime(item.lastMessageTime)}
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.peerJabatan || formatRoleLabel(item.peerRole)}
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                            {item.lastMessage || 'Ketuk untuk mulai chat pribadi'}
                          </p>
                          {item.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                              {item.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Ruang Chat Utama */}
          <div
            className={`flex-1 flex flex-col min-w-0 min-h-0 bg-[#F8FAFC] dark:bg-slate-950/60 ${
              !isMobileDetailOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            {selectedThread ? (
              <>
                {/* Header Percakapan Aktif */}
                <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                  <div className="pt-safe-ios md:hidden" />
                  <div className="px-3.5 py-2.5 sm:px-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setIsMobileDetailOpen(false)}
                        className="md:hidden p-1.5 -ml-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0 touch-manipulation"
                        title="Kembali ke daftar kontak"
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
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {activeName}
                          </h4>
                          <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-[#1A3282] dark:text-blue-300 font-semibold shrink-0">
                            {formatRoleLabel(selectedThread.peerRole)}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                          <span className="truncate">
                            {selectedThread.peerJabatan || 'Admin DPW Sulut'}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium shrink-0">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{selectedThread.peerIsOnline ? 'Online' : 'Privat'}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onClose}
                      className="md:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 touch-manipulation"
                      title="Tutup panel chat"
                    >
                      <X className="w-4 h-4" />
                    </button>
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
                          Mulai Chat Pribadi
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Sampaikan pertanyaan NIK, e-KTA DPP, SK, atau kendala sistem langsung ke{' '}
                          <strong>{activeName}</strong>. Pesan hanya terlihat oleh Anda berdua.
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
                          />
                        ))}
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {isOtherTyping && (
                  <div className="flex items-center gap-2 px-4 py-1.5 bg-white/90 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 text-[11px] text-[#1A3282] dark:text-blue-300 font-medium">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1A3282] dark:bg-blue-400 animate-bounce [animation-delay:0s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1A3282] dark:bg-blue-400 animate-bounce [animation-delay:0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1A3282] dark:bg-blue-400 animate-bounce [animation-delay:0.3s]" />
                    </div>
                    <span>{otherTypingName || activeName} sedang mengetik...</span>
                  </div>
                )}

                <ChatInputBox
                  onSendMessage={handleSendMessage}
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
                  showCategoryPicker={true}
                />
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-[#1A3282] dark:text-blue-300 shadow-2xs">
                  <Shield className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Pilih Kontak Admin
                </h4>
                <p className="text-xs max-w-xs leading-relaxed">
                  Pilih salah satu Admin DPW atau Super Admin di daftar sebelah kiri untuk memulai chat pribadi 1-on-1.
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
