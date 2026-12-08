import React from 'react';
import { MessageSquareText } from 'lucide-react';
import { useDraggableBubble } from './useDraggableBubble';

interface ChatFloatingButtonProps {
  onClick: () => void;
  unreadCount?: number;
  isOpen: boolean;
  role?: string;
}

export const ChatFloatingButton: React.FC<ChatFloatingButtonProps> = ({
  onClick,
  unreadCount = 0,
  isOpen,
  role,
}) => {
  const {
    containerRef,
    position,
    isDragging,
    handlePointerDown,
    handleClickCapture,
  } = useDraggableBubble();

  if (isOpen) return null;

  const isSuperAdmin = role === 'SUPER_ADMIN';
  const label = isSuperAdmin ? 'Pesan' : 'Chat DPW';

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onClickCapture={handleClickCapture}
      style={{
        right: `${position.right}px`,
        bottom: `${position.bottom}px`,
        transform: 'translate3d(0px, 0px, 0px)',
      }}
      className={`fixed z-[9998] touch-none select-none will-change-transform ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className={`relative group h-12 w-12 sm:w-auto sm:px-4 sm:gap-2.5 rounded-full bg-gradient-to-br from-[#1A3282] via-[#21409A] to-[#162B70] text-white ring-1 ring-white/20 dark:ring-white/15 shadow-[0_12px_30px_-8px_rgba(26,50,130,0.65)] flex items-center justify-center transition-all duration-200 ${
          isDragging
            ? 'cursor-grabbing scale-105 ring-4 ring-[#1A3282]/30 shadow-2xl'
            : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-8px_rgba(26,50,130,0.75)] active:scale-95'
        }`}
        title={
          isSuperAdmin
            ? 'Pesan Pribadi Super Admin (Tahan & geser untuk memindahkan)'
            : 'Chat Pribadi Admin DPW (Tahan & geser untuk memindahkan)'
        }
        aria-label={isSuperAdmin ? 'Buka Pesan Pribadi' : 'Buka Chat Admin DPW'}
      >
        <span className="relative flex items-center justify-center shrink-0 pointer-events-none">
          <MessageSquareText className="w-5 h-5 text-[#FFDD00]" />
          <span className="sm:hidden absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#1A3282]" />
        </span>

        <span className="hidden sm:inline text-xs font-semibold tracking-wide text-white whitespace-nowrap pointer-events-none">
          {label}
        </span>

        <span
          className="hidden sm:inline-block w-2 h-2 rounded-full bg-emerald-400 shrink-0 pointer-events-none"
          aria-hidden="true"
        />

        {unreadCount > 0 && (
          <span className="sm:static sm:ml-0.5 absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1.5 rounded-full bg-rose-500 text-white font-bold text-[10px] flex items-center justify-center ring-2 ring-white dark:ring-slate-900 sm:ring-0 shadow-sm pointer-events-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
};
