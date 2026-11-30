import type { RecordBannerPayload } from '../game/types';
import { HallOfAscendantsIcon } from './Icons';

interface RecordBannerToastProps {
  banner: RecordBannerPayload | null;
  onDismiss: () => void;
}

export function RecordBannerToast({ banner, onDismiss }: RecordBannerToastProps) {
  if (!banner) return null;

  const palette =
    banner.accent === 'arcane'
      ? {
          rim: 'linear-gradient(90deg, #7e22ce, #e9d5ff, #7e22ce)',
          title: '#e9d5ff',
          detail: '#dcd3e8',
        }
      : banner.accent === 'emerald'
        ? {
            rim: 'linear-gradient(90deg, #15803d, #86efac, #15803d)',
            title: '#bbf7d0',
            detail: '#d9eee1',
          }
        : banner.accent === 'crimson'
          ? {
              rim: 'linear-gradient(90deg, #b91c1c, #fca5a5, #b91c1c)',
              title: '#fecaca',
              detail: '#eee0e0',
            }
          : {
              rim: 'linear-gradient(90deg, #9e732a, #f9e29c, #9e732a)',
              title: '#f9e29c',
              detail: '#ebe2d1',
            };

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md flex justify-center">
      <button
        key={banner.id}
        type="button"
        tabIndex={-1}
        data-testid="ranking-record-banner"
        data-hud-surface="true"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          onDismiss();
        }}
        className="pointer-events-auto cursor-pointer rpg-hud-shadow animate-modal-enter text-left w-full"
        aria-label={`${banner.title} ${banner.detail}. Clique para dispensar.`}
      >
        <div className="rpg-chamfer-sm p-[1.5px]" style={{ background: palette.rim }}>
          <div className="rpg-stone-surface rpg-chamfer-sm px-4 py-2.5 flex items-center gap-3">
            <div className="shrink-0 w-8 h-8 rpg-bezel-gold-subtle rpg-chamfer-xs p-[1px]">
              <div className="rpg-chamfer-xs w-full h-full bg-[#120d1b] flex items-center justify-center">
                <HallOfAscendantsIcon className="w-5 h-5" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="font-display text-xs font-bold uppercase tracking-[0.14em] truncate"
                style={{ color: palette.title }}
              >
                {banner.title}
              </div>
              <div className="text-[11px] mt-0.5 leading-snug" style={{ color: palette.detail }}>
                {banner.detail}
              </div>
            </div>
            <span aria-hidden="true" className="text-xs text-[#9a9083] shrink-0 pl-1">
              ×
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}
