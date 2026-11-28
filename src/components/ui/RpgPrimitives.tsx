import React from 'react';
import { CloseIcon, LockIcon } from '../Icons';

/* ============================================================================
   DUNGEON ASCENSION — CENTRALIZED FORGED RPG UI COMPONENT PRIMITIVES
   Chamfered obsidian/iron plates, medieval gold bezels, Núcleo violet states
   ============================================================================ */

export type RpgButtonVariant = 'primary' | 'secondary' | 'arcane' | 'gold' | 'danger' | 'ghost';
export type RpgButtonSize = 'lg' | 'md' | 'sm';

interface RpgButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: RpgButtonVariant;
  size?: RpgButtonSize;
  active?: boolean;
  locked?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const BUTTON_SIZE_CLASSES: Record<RpgButtonSize, { chamfer: string; padding: string; text: string }> = {
  lg: {
    chamfer: 'rpg-chamfer-md',
    padding: 'px-6 py-3.5',
    text: 'font-display font-bold text-sm sm:text-base tracking-[0.16em] uppercase',
  },
  md: {
    chamfer: 'rpg-chamfer-sm',
    padding: 'px-4 py-2.5',
    text: 'font-display font-bold text-xs sm:text-[13px] tracking-[0.12em] uppercase',
  },
  sm: {
    chamfer: 'rpg-chamfer-xs',
    padding: 'px-3 py-1.5',
    text: 'font-display font-bold text-[11px] tracking-[0.1em] uppercase',
  },
};

export function RpgButton({
  variant = 'secondary',
  size = 'md',
  active = false,
  locked = false,
  icon,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: RpgButtonProps) {
  const s = BUTTON_SIZE_CLASSES[size];
  const isBlocked = Boolean(disabled || locked);

  return (
    <button
      type={type}
      disabled={isBlocked}
      data-variant={variant}
      data-active={active ? 'true' : undefined}
      data-locked={locked ? 'true' : undefined}
      className={`rpg-btn-shell ${s.chamfer} ${fullWidth ? 'w-full' : ''} ${
        isBlocked ? '' : 'cursor-pointer'
      } ${className}`}
      {...rest}
    >
      <span className={`rpg-btn-inner ${s.chamfer} ${s.padding} ${s.text} whitespace-nowrap`}>
        {locked ? (
          <LockIcon className="w-4 h-4 shrink-0 opacity-75" />
        ) : icon ? (
          <span className="shrink-0 flex items-center justify-center">{icon}</span>
        ) : null}
        <span>{children}</span>
      </span>
    </button>
  );
}

/* ============================================================================
   CHAMFERED FORGED ICON BUTTON (Square Compact & Circular Utility + Badge)
   ============================================================================ */

interface RpgIconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: React.ReactNode;
  shape?: 'square' | 'circle';
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  locked?: boolean;
  badge?: number;
  hotkey?: string;
  tooltipTitle?: string;
  tooltipDesc?: string;
  tooltipAlign?: 'right' | 'left';
}

const ICON_SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-12 h-12 sm:w-[54px] sm:h-[54px]',
};

export function RpgIconButton({
  icon,
  shape = 'square',
  size = 'md',
  active = false,
  locked = false,
  badge,
  hotkey,
  tooltipTitle,
  tooltipDesc,
  tooltipAlign = 'right',
  disabled,
  className = '',
  type = 'button',
  ...rest
}: RpgIconButtonProps) {
  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rpg-chamfer-sm';
  const isBlocked = Boolean(disabled || locked);
  const alignClass = tooltipAlign === 'left' ? 'left-0 sm:left-auto sm:right-0' : 'right-0';

  return (
    <div className="group relative inline-flex">
      <button
        type={type}
        disabled={isBlocked}
        data-variant="secondary"
        data-active={active ? 'true' : undefined}
        data-locked={locked ? 'true' : undefined}
        className={`rpg-btn-shell ${shapeClass} ${ICON_SIZE_MAP[size]} ${
          isBlocked ? '' : 'cursor-pointer'
        } ${className}`}
        {...rest}
      >
        <span className={`rpg-btn-inner ${shapeClass} p-0`}>
          <span className="pointer-events-none flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
            {locked ? <LockIcon className="w-4 h-4 opacity-70" /> : icon}
          </span>
        </span>
      </button>

      {hotkey && (
        <span className="pointer-events-none absolute -bottom-1 -right-1 px-1.5 py-[1px] bg-[#0b0912] border border-[#c99a45]/70 font-mono-num text-[10px] font-bold text-[#f7de9c] leading-none shadow-md">
          {hotkey}
        </span>
      )}

      {badge !== undefined && badge > 0 && (
        <RpgNotificationBadge count={badge} className="absolute -top-1.5 -right-1.5" />
      )}

      {tooltipTitle && (
        <div
          role="tooltip"
          className={`pointer-events-none absolute ${alignClass} top-full mt-2.5 z-50 w-[236px] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 rpg-hud-shadow`}
        >
          <div className="rpg-bezel-gold rpg-chamfer-sm p-[1.5px]">
            <div className="rpg-stone-surface rpg-chamfer-sm px-3.5 py-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-[#f7de9c] tracking-wide leading-tight">
                  {tooltipTitle}
                </span>
                {hotkey && (
                  <span className="shrink-0 font-mono-num text-[10px] font-bold text-[#f7de9c] bg-[#0a080f] border border-[#c99a45]/60 px-1.5 py-0.5 leading-none">
                    {hotkey}
                  </span>
                )}
              </div>
              {tooltipDesc && (
                <>
                  <div className="h-px bg-gradient-to-r from-[#c99a45]/50 via-[#a855f7]/35 to-transparent my-1.5" />
                  <p className="text-[11px] leading-snug text-[#d7ccb8] whitespace-normal">
                    {tooltipDesc}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   NOTIFICATION BADGE (Crimson-Gold Circular Counter Badge)
   ============================================================================ */

export function RpgNotificationBadge({
  count,
  className = '',
}: {
  count: number;
  className?: string;
}) {
  return (
    <span
      className={`pointer-events-none min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-b from-[#e04238] to-[#91191c] border-[1.5px] border-[#f7de9c] text-[10px] font-mono-num font-bold text-white flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${className}`}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

/* ============================================================================
   CHAMFERED FORGED PANEL & MODAL SHELL
   ============================================================================ */

export function RpgPanel({
  bezel = 'gold',
  chamfer = 'md',
  className = '',
  innerClassName = '',
  children,
}: {
  bezel?: 'gold' | 'subtle' | 'arcane' | 'crimson' | 'iron';
  chamfer?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}) {
  const bezelClass =
    bezel === 'gold'
      ? 'rpg-bezel-gold'
      : bezel === 'subtle'
        ? 'rpg-bezel-gold-subtle'
        : bezel === 'arcane'
          ? 'rpg-bezel-arcane'
          : bezel === 'crimson'
            ? 'rpg-bezel-crimson'
            : 'rpg-bezel-iron';

  const chamferClass = `rpg-chamfer-${chamfer}`;

  return (
    <div className={`${bezelClass} ${chamferClass} p-[1.5px] ${className}`}>
      <div className={`rpg-stone-surface ${chamferClass} w-full h-full ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

interface RpgModalShellProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  maxWidthClass?: string;
  heightClass?: string;
  zIndexClass?: string;
  testId?: string;
  ariaLabel: string;
  children: React.ReactNode;
}

export function RpgModalShell({
  title,
  subtitle,
  icon,
  headerRight,
  onClose,
  closeLabel = 'Fechar',
  maxWidthClass = 'max-w-5xl',
  heightClass = 'max-h-[90vh]',
  zIndexClass = 'z-40',
  testId,
  ariaLabel,
  children,
}: RpgModalShellProps) {
  return (
    <div className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-[#040307]/84 p-3 sm:p-6`}>
      <div className={`w-full ${maxWidthClass} ${heightClass} flex flex-col rpg-panel-shadow animate-modal-enter`}>
        <div className="rpg-bezel-gold rpg-chamfer-lg p-[2px] flex flex-col max-h-full overflow-hidden">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            data-testid={testId}
            className="rpg-stone-surface rpg-chamfer-lg flex flex-col max-h-full overflow-hidden"
          >
            {/* Ornate Forged Header */}
            <div className="relative flex items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-gradient-to-b from-[#1e182c] to-[#120e1a] border-b border-[#c99a45]/35 shrink-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {icon && (
                  <div className="rpg-bezel-gold rpg-chamfer-sm p-[1.5px] shrink-0">
                    <div className="rpg-chamfer-sm w-10 h-10 sm:w-11 sm:h-11 bg-[#110d19] flex items-center justify-center shadow-inner">
                      {icon}
                    </div>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {subtitle && (
                    <div className="flex items-center gap-1.5 text-[10px] font-mono-num uppercase tracking-[0.18em] text-[#d4a64a]">
                      <span className="text-[#c084fc] shrink-0" aria-hidden="true">◆</span>
                      <span className="truncate">{subtitle}</span>
                    </div>
                  )}
                  <h2 className="font-display text-base sm:text-xl font-bold text-[#f7e7c1] tracking-[0.08em] uppercase truncate">
                    {title}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {headerRight}
                {onClose && (
                  <RpgButton
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                    aria-label={closeLabel}
                    icon={<CloseIcon className="w-3.5 h-3.5" />}
                  >
                    {closeLabel}
                  </RpgButton>
                )}
              </div>
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   FORGED TAB BAR (Matching "TAB BUTTONS" from Reference UI Kit)
   ============================================================================ */

export interface RpgTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  testId?: string;
}

export function RpgTabBar<T extends string>({
  tabs,
  activeTab,
  onSelect,
  ariaLabel = 'Abas',
  className = '',
}: {
  tabs: Array<RpgTabItem<T>>;
  activeTab: T;
  onSelect: (id: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <nav
      aria-label={ariaLabel}
      className={`flex items-end gap-1.5 px-4 sm:px-6 pt-3 bg-[#0d0a13] border-b border-[#c99a45]/35 overflow-x-auto shrink-0 ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            data-testid={tab.testId}
            onClick={() => onSelect(tab.id)}
            className={`relative rpg-chamfer-tab p-[1.5px] pb-0 shrink-0 transition-all duration-150 cursor-pointer ${
              active
                ? 'bg-gradient-to-b from-[#fff0bc] via-[#d9a645] to-[#a855f7] z-10'
                : 'bg-gradient-to-b from-[#6e5b42]/55 to-[#2b2438]/65 hover:from-[#c99a45]/80 hover:to-[#5b3d85]/70'
            }`}
          >
            <span
              className={`rpg-chamfer-tab flex items-center gap-2 px-3.5 sm:px-4 py-2.5 font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] whitespace-nowrap transition-colors ${
                active
                  ? 'bg-gradient-to-b from-[#5d23a3] via-[#3c156e] to-[#260c47] text-[#ffffff] shadow-[inset_0_1px_0_rgba(255,243,200,0.45),inset_0_-2px_8px_rgba(216,166,255,0.4)]'
                  : 'bg-gradient-to-b from-[#1a1624] to-[#120f1a] text-[#a79c8e] hover:text-[#f3e4c2]'
              }`}
            >
              {tab.icon && <span className="shrink-0 flex items-center">{tab.icon}</span>}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`font-mono-num text-[10px] px-1.5 py-0.5 leading-none ${
                    active ? 'bg-[#170829]/80 text-[#f7de9c]' : 'bg-[#0b0910] text-[#9a9083]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/* ============================================================================
   SECTION HEADERS, DIVIDERS & STAT PLATES
   ============================================================================ */

export function RpgSectionLabel({
  children,
  accent = 'gold',
  className = '',
}: {
  children: React.ReactNode;
  accent?: 'gold' | 'arcane';
  className?: string;
}) {
  return (
    <h3
      className={`flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.18em] ${
        accent === 'arcane' ? 'text-[#d8b4fe]' : 'text-[#e5bd6c]'
      } ${className}`}
    >
      <span className={accent === 'arcane' ? 'text-[#a855f7]' : 'text-[#d4a64a]'} aria-hidden="true">
        ◆
      </span>
      <span>{children}</span>
    </h3>
  );
}

export function RpgDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 my-3 ${className}`} aria-hidden="true">
      <span className="flex-1 h-px bg-gradient-to-r from-transparent via-[#c99a45]/55 to-[#c99a45]/75" />
      <span className="w-2.5 h-2.5 rotate-45 bg-gradient-to-br from-[#e9d5ff] via-[#9333ea] to-[#4c1d95] border border-[#f7de9c]" />
      <span className="flex-1 h-px bg-gradient-to-l from-transparent via-[#c99a45]/55 to-[#c99a45]/75" />
    </div>
  );
}

export function RpgStatPlate({
  label,
  value,
  accentColor,
  className = '',
}: {
  label: string;
  value: React.ReactNode;
  accentColor?: string;
  className?: string;
}) {
  return (
    <div className={`rpg-bezel-iron rpg-chamfer-xs p-[1px] ${className}`}>
      <div className="rpg-chamfer-xs bg-gradient-to-b from-[#171321] to-[#0f0c16] px-3 py-2.5 h-full">
        <div className="text-[10px] uppercase tracking-[0.14em] text-[#9a9083]">{label}</div>
        <div
          className="font-mono-num text-sm sm:text-base font-bold text-[#f7de9c] mt-0.5 tabular-nums"
          style={accentColor ? { color: accentColor } : undefined}
        >
          {value}
        </div>
      </div>
    </div>
  );
}
