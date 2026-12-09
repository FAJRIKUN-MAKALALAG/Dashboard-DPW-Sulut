import React from 'react';
import { Check, CheckCheck, Paperclip, Trash2 } from 'lucide-react';
import { SupportMessage } from './types';
import { formatChatTime } from './chatUtils';

interface ChatMessageBubbleProps {
  message: SupportMessage;
  isMyMessage: boolean;
  canDelete?: boolean;
  onDelete?: (messageId: string) => void;
}

const CATEGORY_BADGE_MAP: Record<string, { label: string; cls: string }> = {
  NIK_DATA: {
    label: 'Data NIK',
    cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  SK_KEPENGURUSAN: {
    label: 'SK Pengurus',
    cls: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
  },
  EKTA_DPP: {
    label: 'e-KTA DPP',
    cls: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25',
  },
  KENDALA_SISTEM: {
    label: 'Kendala Sistem',
    cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  },
};

const EMOJI_ONLY_RE = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u;

function isShortEmojiOnly(text: string): boolean {
  const trimmed = (text || '').trim();
  if (!trimmed || !EMOJI_ONLY_RE.test(trimmed)) return false;
  const compact = trimmed.replace(/[\s\uFE0F\u200D]/g, '');
  return [...compact].length >= 1 && [...compact].length <= 3;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  message,
  isMyMessage,
  canDelete = false,
  onDelete,
}) => {
  const catBadge =
    message.category && message.category !== 'UMUM'
      ? CATEGORY_BADGE_MAP[message.category] || null
      : null;
  const emojiOnly = isShortEmojiOnly(message.message);

  return (
    <div
      className={`group flex flex-col ${
        isMyMessage ? 'items-end' : 'items-start'
      } my-1.5 animate-in fade-in duration-150`}
    >
      <div
        className={`relative max-w-[85%] sm:max-w-[74%] rounded-2xl px-3.5 py-2.5 text-[13px] sm:text-xs leading-relaxed transition-all ${
          isMyMessage
            ? 'bg-[#1A3282] text-white rounded-br-sm shadow-2xs'
            : 'bg-white dark:bg-slate-800/95 text-slate-800 dark:text-slate-100 rounded-bl-sm border border-slate-200/75 dark:border-slate-700/75 shadow-2xs'
        }`}
      >
        {catBadge && (
          <div className="mb-1.5">
            <span
              className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                isMyMessage
                  ? 'bg-white/15 text-[#FFDD00] border-white/20'
                  : catBadge.cls
              }`}
            >
              {catBadge.label}
            </span>
          </div>
        )}

        <div
          className={`whitespace-pre-wrap break-words ${
            emojiOnly ? 'text-2xl leading-snug tracking-wide' : ''
          }`}
        >
          {message.message}
        </div>

        {message.attachmentUrl && (
          <div
            className={`mt-2 pt-2 border-t ${
              isMyMessage ? 'border-white/20' : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <a
              href={message.attachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] underline opacity-90 hover:opacity-100"
            >
              <Paperclip className="w-3 h-3" />
              <span>Lihat Lampiran</span>
            </a>
          </div>
        )}

        <div
          className={`flex items-center justify-end gap-1.5 mt-1 text-[10px] select-none ${
            isMyMessage ? 'text-blue-100/80' : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          <span>{formatChatTime(message.createdAt)}</span>

          {isMyMessage && (
            <span
              className="inline-flex items-center"
              title={message.isRead ? 'Dibaca' : 'Terkirim'}
            >
              {message.isRead ? (
                <CheckCheck className="w-3.5 h-3.5 text-[#FFDD00]" />
              ) : (
                <Check className="w-3.5 h-3.5 text-blue-200/75" />
              )}
            </span>
          )}

          {canDelete && onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm('Hapus pesan ini secara permanen?')) {
                  onDelete(message.id);
                }
              }}
              className={`p-0.5 rounded transition-opacity cursor-pointer ml-0.5 ${
                isMyMessage
                  ? 'text-blue-200/70 hover:text-rose-200 hover:bg-white/10'
                  : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50'
              } sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100`}
              title="Hapus pesan"
              aria-label="Hapus pesan"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
