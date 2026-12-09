import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Tag,
  ChevronDown,
  MessageSquare,
  FileText,
  CreditCard,
  AlertTriangle,
  Hash,
  Smile,
} from 'lucide-react';
import { ChatCategory } from './types';

interface ChatInputBoxProps {
  onSendMessage: (text: string, category: ChatCategory) => void;
  onTyping?: () => void;
  disabled?: boolean;
  placeholder?: string;
  showCategoryPicker?: boolean;
}

const CATEGORY_OPTIONS: {
  id: ChatCategory;
  label: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'UMUM', label: 'Umum', desc: 'Koordinasi & pesan langsung', Icon: MessageSquare },
  { id: 'NIK_DATA', label: 'Data NIK', desc: 'Perbaikan NIK atau data ganda', Icon: Hash },
  { id: 'SK_KEPENGURUSAN', label: 'SK Pengurus', desc: 'Permohonan / pembaruan SK', Icon: FileText },
  { id: 'EKTA_DPP', label: 'e-KTA DPP', desc: 'Penerbitan kartu anggota DPP', Icon: CreditCard },
  { id: 'KENDALA_SISTEM', label: 'Kendala Sistem', desc: 'Laporan bug atau error aplikasi', Icon: AlertTriangle },
];

const QUICK_TEMPLATES = [
  'Mohon bantuan verifikasi NIK',
  'Mohon cek penerbitan e-KTA DPP',
  'Permohonan update SK Kepengurusan',
];

const RECENT_EMOJIS_KEY = 'nasdem_chat_recent_emojis_v1';
const DEFAULT_RECENT_EMOJIS = ['😊', '🙏', '👍', '✅', '🔥', '🎉', '🫡', '❤️'];

const EMOJI_GROUPS: { id: string; label: string; emojis: string[] }[] = [
  {
    id: 'smileys',
    label: 'Ekspresi',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
      '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘',
      '😋', '😜', '🤔', '🫡', '😐', '😑', '😔', '😢',
      '😭', '😤', '😮', '😲', '🥳', '🤩', '😎', '😴',
    ],
  },
  {
    id: 'gestures',
    label: 'Tangan',
    emojis: [
      '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤙', '👏',
      '🙌', '👐', '🤝', '🙏', '💪', '✍️', '👋', '🫶',
    ],
  },
  {
    id: 'symbols',
    label: 'Simbol',
    emojis: [
      '❤️', '🧡', '💛', '💙', '💚', '⭐', '🌟', '✨',
      '🔥', '💯', '✅', '❌', '⚠️', '📌', '📍', '🚀',
      '🎉', '🎊', '🏆', '🎯', '💡', '🔔', '📢', '🛡️',
    ],
  },
  {
    id: 'work',
    label: 'Kerja',
    emojis: [
      '📄', '📝', '📋', '📁', '📊', '📈', '💳', '🪪',
      '🗳️', '🏛️', '🏢', '📱', '💻', '📞', '🕐', '📅',
    ],
  },
];

function loadRecentEmojis(): string[] {
  if (typeof window === 'undefined') return DEFAULT_RECENT_EMOJIS;
  try {
    const raw = localStorage.getItem(RECENT_EMOJIS_KEY);
    if (!raw) return DEFAULT_RECENT_EMOJIS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 8).map(String);
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_RECENT_EMOJIS;
}

export const ChatInputBox: React.FC<ChatInputBoxProps> = ({
  onSendMessage,
  onTyping,
  disabled = false,
  placeholder = 'Tulis pesan...',
  showCategoryPicker = true,
}) => {
  const [text, setText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ChatCategory>('UMUM');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [activeEmojiGroup, setActiveEmojiGroup] = useState<string>('smileys');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => loadRecentEmojis());

  const lastTypingTimeRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsPickerOpen(false);
        setIsEmojiPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [text]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    const now = Date.now();
    if (now - lastTypingTimeRef.current > 1200) {
      lastTypingTimeRef.current = now;
      onTyping?.();
    }
  };

  const handleInsertEmoji = (emoji: string) => {
    if (disabled) return;
    const el = textareaRef.current;
    if (el) {
      const start = el.selectionStart ?? text.length;
      const end = el.selectionEnd ?? text.length;
      const nextText = text.slice(0, start) + emoji + text.slice(end);
      setText(nextText);
      const nextCursor = start + emoji.length;
      requestAnimationFrame(() => {
        el.focus();
        try {
          el.setSelectionRange(nextCursor, nextCursor);
        } catch {
          /* ignore */
        }
      });
    } else {
      setText((prev) => prev + emoji);
    }

    setRecentEmojis((prev) => {
      const next = [emoji, ...prev.filter((item) => item !== emoji)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

    const now = Date.now();
    if (now - lastTypingTimeRef.current > 1200) {
      lastTypingTimeRef.current = now;
      onTyping?.();
    }
  };

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim() || disabled) return;
    onSendMessage(text.trim(), selectedCategory);
    setText('');
    setIsEmojiPickerOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && isEmojiPickerOpen) {
      e.stopPropagation();
      setIsEmojiPickerOpen(false);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const applyTemplate = (tpl: string) => {
    setText((prev) => (prev ? `${prev} ${tpl}` : tpl));
    textareaRef.current?.focus();
    onTyping?.();
  };

  const activeCategory =
    CATEGORY_OPTIONS.find((c) => c.id === selectedCategory) || CATEGORY_OPTIONS[0];
  const currentEmojiGroup =
    EMOJI_GROUPS.find((g) => g.id === activeEmojiGroup) || EMOJI_GROUPS[0];
  const canSend = Boolean(text.trim()) && !disabled;

  return (
    <div
      ref={containerRef}
      style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
      className="px-3.5 pt-3 sm:px-5 sm:pt-3.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-t border-slate-200/75 dark:border-slate-800/80 space-y-2.5 relative z-20 shrink-0"
    >
      {showCategoryPicker && (
        <div className="flex flex-wrap items-center gap-1.5 relative z-30">
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsPickerOpen((v) => !v);
                setIsEmojiPickerOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-[#1A3282] dark:text-blue-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 transition-colors cursor-pointer touch-manipulation"
            >
              <Tag className="w-3 h-3 text-[#1A3282] dark:text-amber-400 shrink-0" />
              <span>{activeCategory.label}</span>
              <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
            </button>

            {isPickerOpen && (
              <div className="absolute bottom-full mb-2 left-0 z-50 w-64 max-w-[90vw] bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
                <div className="text-[10px] font-bold px-2.5 py-1 text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Topik Pesan
                </div>
                {CATEGORY_OPTIONS.map((c) => {
                  const Icon = c.Icon;
                  const isActive = selectedCategory === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(c.id);
                        setIsPickerOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#1A3282] text-white'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                          isActive ? 'text-[#FDB813]' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="leading-tight font-semibold">{c.label}</div>
                        <div
                          className={`text-[10px] leading-tight truncate mt-0.5 ${
                            isActive ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          {c.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1 overflow-x-auto">
            {QUICK_TEMPLATES.map((tpl, i) => (
              <button
                key={i}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="px-2.5 py-1 rounded-full text-[10px] bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 truncate max-w-[180px] cursor-pointer transition-colors"
                title={tpl}
              >
                + {tpl}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="relative">
        {/* Popover Emoji Picker */}
        {isEmojiPickerOpen && (
          <div className="absolute bottom-full mb-2.5 left-0 z-50 w-[300px] sm:w-[328px] max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/90 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Sering Dipakai */}
            <div className="px-3 pt-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                Sering Dipakai
              </div>
              <div className="grid grid-cols-8 gap-1">
                {recentEmojis.map((em) => (
                  <button
                    key={`recent-${em}`}
                    type="button"
                    onClick={() => handleInsertEmoji(em)}
                    className="h-8 w-full rounded-lg flex items-center justify-center text-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-all cursor-pointer touch-manipulation"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {/* Kategori Tab */}
            <div className="px-2.5 py-1.5 flex items-center gap-1 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 overflow-x-auto">
              {EMOJI_GROUPS.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setActiveEmojiGroup(grp.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors cursor-pointer ${
                    activeEmojiGroup === grp.id
                      ? 'bg-[#1A3282] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {grp.label}
                </button>
              ))}
            </div>

            {/* Grid Emoji */}
            <div className="p-2.5 max-h-44 overflow-y-auto grid grid-cols-8 gap-1">
              {currentEmojiGroup.emojis.map((em) => (
                <button
                  key={`${currentEmojiGroup.id}-${em}`}
                  type="button"
                  onClick={() => handleInsertEmoji(em)}
                  className="h-8 w-full rounded-lg flex items-center justify-center text-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-all cursor-pointer touch-manipulation"
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="flex items-end gap-1.5 p-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl shadow-2xs focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-[#1A3282]/50 dark:focus-within:border-blue-400/60 focus-within:ring-4 focus-within:ring-[#1A3282]/10 transition-all"
        >
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setIsEmojiPickerOpen((v) => !v);
              setIsPickerOpen(false);
            }}
            className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer touch-manipulation disabled:opacity-40 ${
              isEmojiPickerOpen
                ? 'bg-[#1A3282]/10 text-[#1A3282] dark:bg-blue-500/20 dark:text-[#FFDD00]'
                : 'text-slate-500 hover:text-[#1A3282] hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-[#FFDD00] dark:hover:bg-slate-700/60'
            }`}
            title="Sisipkan Emoji"
            aria-label="Pilih Emoji"
            aria-expanded={isEmojiPickerOpen}
          >
            <Smile className="w-4.5 h-4.5" />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="flex-1 max-h-28 min-h-[38px] py-2 px-1 text-base sm:text-[13px] leading-snug bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none resize-none touch-manipulation"
          />

          <button
            type="submit"
            disabled={!canSend}
            className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-all touch-manipulation ${
              canSend
                ? 'bg-[#1A3282] hover:bg-[#152868] text-[#FFDD00] shadow-xs cursor-pointer active:scale-95'
                : 'bg-slate-200/80 dark:bg-slate-700/70 text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
            title="Kirim Pesan (Enter)"
            aria-label="Kirim Pesan"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
