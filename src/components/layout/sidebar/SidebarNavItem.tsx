import React from 'react';

interface SidebarNavItemProps {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  badge?: React.ReactNode;
  isActive?: boolean;
  isCollapsed: boolean;
  title?: string;
  onClick: () => void;
  variant?: 'default' | 'subtle' | 'customIcon';
  customIconBoxClass?: string;
  labelClassName?: string;
  extraTopMargin?: boolean;
}

export const SidebarNavItem: React.FC<SidebarNavItemProps> = ({
  icon,
  label,
  subtitle,
  badge,
  isActive = false,
  isCollapsed,
  title,
  onClick,
  variant = 'default',
  customIconBoxClass,
  labelClassName = '',
  extraTopMargin = false,
}) => {
  const textHiddenIfCollapsed = isCollapsed ? 'lg:hidden' : '';

  const baseButtonClass =
    variant === 'default'
      ? `group flex items-center ${isCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between px-3.5'} py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer w-full ${
          isActive
            ? 'bg-[#1A3282] hover:bg-[#21409A] dark:bg-[#21409A] text-white border-l-[3px] border-l-[#FFDD00] shadow-xs'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
        }`
      : variant === 'customIcon'
      ? `group flex items-center ${isCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between px-3.5'} w-full py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-all duration-150 cursor-pointer`
      : `flex items-center ${isCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between px-3.5'} w-full py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer`;

  const sanitizedCustomIconClass = customIconBoxClass
    ? `${customIconBoxClass.replace(/\bflex\b/g, '').trim()} hidden lg:flex`
    : undefined;

  const iconContainerClass = sanitizedCustomIconClass
    ? sanitizedCustomIconClass
    : variant === 'default'
    ? `w-7 h-7 rounded-lg hidden lg:flex items-center justify-center shrink-0 transition-colors ${
        isActive
          ? 'bg-white/15 text-white'
          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-slate-200 dark:group-hover:bg-slate-700'
      }`
    : 'w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hidden lg:flex items-center justify-center shrink-0 transition-colors';

  const subtitleColorClass =
    variant === 'default' && isActive
      ? 'text-white/75'
      : 'text-slate-400 dark:text-slate-500';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title || label}
      className={`${baseButtonClass} ${extraTopMargin ? 'mt-1' : ''}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isCollapsed && <div className={iconContainerClass}>{icon}</div>}
        <div className={`text-left ${textHiddenIfCollapsed} min-w-0`}>
          <span className={`block leading-none truncate ${labelClassName}`}>{label}</span>
          {subtitle && (
            <span className={`text-[10px] font-normal block mt-0.5 leading-none truncate ${subtitleColorClass}`}>
              {subtitle}
            </span>
          )}
        </div>
      </div>
      {badge && (
        <div className={`shrink-0 ${textHiddenIfCollapsed}`}>{badge}</div>
      )}
    </button>
  );
};
