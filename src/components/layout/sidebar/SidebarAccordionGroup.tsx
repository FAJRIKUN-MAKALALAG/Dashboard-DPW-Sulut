import React from 'react';
import { ChevronDown } from 'lucide-react';

interface SidebarAccordionGroupProps {
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  isCollapsed: boolean;
  collapsedBadge?: React.ReactNode;
  withDivider?: boolean;
  children: React.ReactNode;
}

export const SidebarAccordionGroup: React.FC<SidebarAccordionGroupProps> = ({
  label,
  isOpen,
  onToggle,
  isCollapsed,
  collapsedBadge,
  withDivider = true,
  children,
}) => {
  const textHiddenIfCollapsed = isCollapsed ? 'lg:hidden' : '';

  return (
    <div className={withDivider ? 'pt-2 border-t border-slate-100 dark:border-slate-800' : ''}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`flex items-center justify-between w-full px-3 py-1.5 rounded-lg hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors cursor-pointer mb-1 ${textHiddenIfCollapsed}`}
      >
        <span className="text-[10px] font-bold tracking-wider text-slate-500 dark:text-slate-400 uppercase truncate">
          {label}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {!isOpen && collapsedBadge}
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
              isOpen ? 'rotate-0' : '-rotate-90'
            }`}
          />
        </div>
      </button>

      {(isOpen || isCollapsed) && <div className="space-y-1">{children}</div>}
    </div>
  );
};
