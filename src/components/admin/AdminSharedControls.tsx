import type { ReactNode } from 'react';
import type { Rarity } from '../../game/types';

export const RARITY_OPTIONS: Array<{ value: Rarity; label: string; color: string }> = [
  { value: 'common', label: 'Comum', color: '#cbd5e1' },
  { value: 'uncommon', label: 'Incomum', color: '#4ade80' },
  { value: 'rare', label: 'Raro', color: '#38bdf8' },
  { value: 'epic', label: 'Épico', color: '#c084fc' },
  { value: 'legendary', label: 'Lendário', color: '#facc15' },
  { value: 'mythic', label: 'Mítico', color: '#fb7185' },
];

export function AdminSection({
  title,
  right,
  children,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border border-[#c99a45]/22 bg-[#120e1b] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2 border-b border-[#c99a45]/18 pb-1.5">
        <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#e7c57a]">
          {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  );
}

export function AdminBtn({
  children,
  onClick,
  disabled = false,
  tone = 'neutral',
  active = false,
  className = '',
  title,
  testId,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'neutral' | 'gold' | 'arcane' | 'danger' | 'emerald';
  active?: boolean;
  className?: string;
  title?: string;
  testId?: string;
}) {
  const toneClasses = active
    ? 'bg-[#4f1e88] border-[#e9d5ff] text-white'
    : tone === 'gold'
      ? 'bg-[#2a1f0f] hover:bg-[#3b2b14] border-[#c99a45]/70 text-[#f7de9c]'
      : tone === 'arcane'
        ? 'bg-[#25133f] hover:bg-[#341a59] border-[#a855f7]/65 text-[#e9d5ff]'
        : tone === 'danger'
          ? 'bg-[#311018] hover:bg-[#471622] border-[#f43f5e]/60 text-[#fda4af]'
          : tone === 'emerald'
            ? 'bg-[#102a20] hover:bg-[#163b2d] border-[#34d399]/60 text-[#a7f3d0]'
            : 'bg-[#1a1526] hover:bg-[#251e36] border-[#c99a45]/30 text-[#e7dfd1]';

  return (
    <button
      type="button"
      title={title}
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={`px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${toneClasses} ${className}`}
    >
      {children}
    </button>
  );
}

export function AdminToggle({
  label,
  hint,
  checked,
  onChange,
  disabled = false,
  accent = 'arcane',
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  accent?: 'arcane' | 'gold' | 'danger' | 'emerald';
}) {
  const activeStyle =
    accent === 'danger'
      ? 'bg-[#7f1d1d] border-[#fca5a5] text-white'
      : accent === 'emerald'
        ? 'bg-[#065f46] border-[#6ee7b7] text-white'
        : accent === 'gold'
          ? 'bg-[#785315] border-[#fde68a] text-white'
          : 'bg-[#5b21b6] border-[#ddd6fe] text-white';

  return (
    <div className="flex items-center justify-between gap-2 py-1 border-b border-white/5 last:border-b-0">
      <div className="min-w-0">
        <div className="text-xs text-[#ece4d6] leading-tight">{label}</div>
        {hint && <div className="text-[10px] text-[#9b9182] leading-snug mt-0.5">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`shrink-0 px-2.5 py-1 text-[10px] font-mono-num uppercase tracking-wider border cursor-pointer transition-colors disabled:opacity-40 ${
          checked
            ? activeStyle
            : 'bg-[#161221] border-white/15 text-[#9b9182] hover:text-[#ece4d6]'
        }`}
      >
        {checked ? 'Ativo' : 'Off'}
      </button>
    </div>
  );
}

export function AdminNumberInput({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
  suffix?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-[11px] text-[#bfb5a4]">
      <span className="truncate">{label}</span>
      <div className="flex items-center bg-[#0b0812] border border-[#c99a45]/30 focus-within:border-[#f7de9c]">
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (Number.isFinite(parsed)) onChange(parsed);
          }}
          className="w-full bg-transparent px-2 py-1 text-xs font-mono-num text-[#f7f1e5] outline-none"
        />
        {suffix && <span className="pr-2 text-[10px] font-mono-num text-[#9a9083]">{suffix}</span>}
      </div>
    </label>
  );
}

export function AdminSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="flex flex-col gap-1 text-[11px] text-[#bfb5a4]">
      <span className="truncate">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#0b0812] border border-[#c99a45]/30 focus:border-[#f7de9c] px-2 py-1.5 text-xs text-[#f7f1e5] outline-none cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#120e1b] text-[#f7f1e5]">
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AdminMetricCell({
  label,
  value,
  accent = '#f7e7c1',
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="bg-[#0b0812] border border-[#c99a45]/20 px-2.5 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-[#9a9083] truncate">{label}</div>
      <div className="font-mono-num text-xs font-bold mt-0.5 truncate" style={{ color: accent }}>
        {value}
      </div>
    </div>
  );
}
