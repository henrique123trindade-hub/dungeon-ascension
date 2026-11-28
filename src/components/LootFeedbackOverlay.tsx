import { EQUIPMENT_SLOT_LABELS, RARITY_META } from '../game/systems/balance';
import type { LootHintNotification, LootToastNotification } from '../game/systems/lootDiscovery';
import { EquipmentSlotIcon, InventoryIcon } from './Icons';

interface LootHintBannerProps {
  hint: LootHintNotification;
  onDismiss: () => void;
}

/**
 * Compact dark-fantasy educational hint rendered inside the top-center HUD stack
 * so it never obscures the player, nearby floor drops, or the boss health plaque.
 */
export function LootHintBanner({ hint, onDismiss }: LootHintBannerProps) {
  return (
    <button
      key={hint.id}
      type="button"
      tabIndex={-1}
      data-hud-surface="true"
      data-testid="loot-hint-banner"
      aria-label={`Dica: ${hint.text}. Clique para dispensar.`}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        onDismiss();
      }}
      className="pointer-events-auto cursor-pointer block w-full max-w-[468px] text-left rpg-hud-shadow animate-modal-enter group"
    >
      <div
        className="rpg-chamfer-sm p-[1.5px]"
        style={{
          background:
            hint.kind === 'first_pickup'
              ? 'linear-gradient(135deg, #f7de9c 0%, #c084fc 52%, #9e732a 100%)'
              : 'linear-gradient(135deg, #f7de9c 0%, #c99a45 55%, #7c5620 100%)',
        }}
      >
        <div className="rpg-stone-surface rpg-chamfer-sm px-3.5 py-2.5 relative overflow-hidden">
          <div className="flex items-start gap-3">
            <div
              className="w-8 h-8 shrink-0 rpg-chamfer-xs bg-[#0d0914] border border-[#c99a45]/60 flex items-center justify-center mt-0.5"
              style={{
                boxShadow:
                  hint.kind === 'first_pickup'
                    ? 'inset 0 0 12px rgba(192,132,252,0.28)'
                    : 'inset 0 0 12px rgba(212,166,74,0.24)',
              }}
            >
              <InventoryIcon className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#f7de9c]">
                  ◆ {hint.kind === 'first_pickup' ? 'Equipamento Adquirido' : 'Dica da Torre'}
                </span>
                <span className="font-mono-num text-[10px] text-[#9f9587] group-hover:text-[#f7de9c] transition-colors shrink-0">
                  Clique para fechar ×
                </span>
              </div>
              <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-[#f5efe4] leading-snug hud-text-shadow">
                {hint.text}
              </p>
            </div>
          </div>

          {/* Smooth depleting duration bar */}
          <div className="mt-2 h-[2px] w-full bg-white/10 overflow-hidden">
            <div
              key={hint.id}
              className="h-full origin-left animate-rpg-timer-drain"
              style={{
                animationDuration: `${hint.durationMs}ms`,
                background:
                  hint.kind === 'first_pickup'
                    ? 'linear-gradient(90deg, #c084fc, #f7de9c)'
                    : 'linear-gradient(90deg, #c99a45, #f7de9c)',
              }}
            />
          </div>
        </div>
      </div>
    </button>
  );
}

interface LootToastStackProps {
  toasts: LootToastNotification[];
  onDismissToast: (id: number) => void;
}

/**
 * Compact side notification stack for Rare, Epic, Legendary & Mythic acquisitions.
 * Auto-dismisses after seconds OR immediately with a single click.
 */
export function LootToastStack({ toasts, onDismissToast }: LootToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      data-testid="loot-toast-stack"
      className="fixed top-[184px] sm:top-[192px] right-3.5 z-30 pointer-events-none flex flex-col items-end gap-2 w-[256px] sm:w-[274px]"
    >
      {toasts.map((toast) => {
        const meta = RARITY_META[toast.item.rarity];
        const isTierHigh = toast.item.rarity === 'legendary' || toast.item.rarity === 'mythic';
        const bezelGradient =
          toast.item.rarity === 'mythic'
            ? 'linear-gradient(135deg, #fecdd3 0%, #f43f5e 45%, #f59e0b 100%)'
            : toast.item.rarity === 'legendary'
              ? 'linear-gradient(135deg, #fef08a 0%, #f59e0b 50%, #92400e 100%)'
              : toast.item.rarity === 'epic'
                ? 'linear-gradient(135deg, #f3e8ff 0%, #c084fc 52%, #581c87 100%)'
                : 'linear-gradient(135deg, #bae6fd 0%, #38bdf8 52%, #0c4a6e 100%)';

        return (
          <button
            key={toast.id}
            type="button"
            tabIndex={-1}
            data-hud-surface="true"
            data-testid={`loot-toast-item-${toast.item.rarity}`}
            aria-label={`${meta.label}: ${toast.item.name}. Clique para fechar.`}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onDismissToast(toast.id);
            }}
            className="pointer-events-auto cursor-pointer w-full text-left rpg-hud-shadow animate-loot-toast-in group"
          >
            <div className="rpg-chamfer-sm p-[1.5px]" style={{ background: bezelGradient }}>
              <div
                className="rpg-stone-surface rpg-chamfer-sm px-3 py-2 relative overflow-hidden"
                style={
                  isTierHigh
                    ? {
                        boxShadow: `inset 0 0 22px ${meta.color}2b`,
                      }
                    : undefined
                }
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 shrink-0 rpg-chamfer-xs bg-[#0b0812] border flex items-center justify-center"
                    style={{
                      borderColor: `${meta.color}88`,
                      color: meta.color,
                      boxShadow: `inset 0 0 12px ${meta.color}30`,
                    }}
                  >
                    <EquipmentSlotIcon slot={toast.item.slot} className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] truncate"
                        style={{ color: meta.color }}
                      >
                        ◆ {meta.label} · {EQUIPMENT_SLOT_LABELS[toast.item.slot]}
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-mono-num text-[11px] text-[#91877c] group-hover:text-[#f7de9c] leading-none shrink-0"
                      >
                        ×
                      </span>
                    </div>
                    <div
                      className="font-display text-xs sm:text-[13px] font-bold truncate mt-0.5 hud-text-shadow"
                      style={{ color: isTierHigh ? '#fff7e6' : '#f2ead9' }}
                    >
                      {toast.item.name}
                    </div>
                  </div>
                </div>

                {/* Smooth depleting duration bar */}
                <div className="mt-1.5 h-[2px] w-full bg-white/10 overflow-hidden">
                  <div
                    key={toast.id}
                    className="h-full origin-left animate-rpg-timer-drain"
                    style={{
                      animationDuration: `${toast.durationMs}ms`,
                      backgroundColor: meta.color,
                    }}
                  />
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
