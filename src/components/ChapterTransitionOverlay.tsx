import React, { useEffect, useRef } from 'react';
import { CHAPTERS } from '../game/data/lore';
import { RpgDivider } from './ui/RpgPrimitives';

export const CHAPTER_BANNER_AUTO_DISMISS_MS = 5000;

interface ChapterTransitionOverlayProps {
  chapterIndex: number;
  floor: number;
  isFirstDiscovery: boolean;
  onDismiss: () => void;
}

export const ChapterTransitionOverlay: React.FC<ChapterTransitionOverlayProps> = ({
  chapterIndex,
  floor,
  isFirstDiscovery,
  onDismiss,
}) => {
  const chapter = CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, chapterIndex))];
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismissRef.current();
    }, CHAPTER_BANNER_AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [chapterIndex, floor, isFirstDiscovery]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-14 sm:top-16 z-30 flex justify-center px-4 pointer-events-none"
    >
      <button
        type="button"
        tabIndex={-1}
        data-hud-surface="true"
        data-testid="chapter-transition-banner"
        aria-label={`${chapter.region}, Andar ${floor}. Clique para fechar.`}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          onDismissRef.current();
        }}
        className="pointer-events-auto cursor-pointer max-w-xl w-full rpg-panel-shadow animate-modal-enter text-center"
      >
        <div className="rpg-bezel-gold rpg-chamfer-md p-[2px]">
          <div
            className="rpg-stone-surface rpg-chamfer-md px-7 pt-5 pb-4 text-center border-t-2 relative overflow-hidden"
            style={{ borderTopColor: chapter.accentColor }}
          >
            <div className="flex items-center justify-center gap-3 text-[11px] font-mono-num uppercase tracking-[0.26em]">
              <span style={{ color: chapter.accentColor }} className="font-bold">
                {chapter.roman}
              </span>
              <span className="text-[#c99a45]">◆</span>
              <span className="text-[#d7ccb8]">Andar {floor}</span>
              {isFirstDiscovery && (
                <>
                  <span className="text-[#c99a45]">◆</span>
                  <span className="text-[#f7de9c] font-semibold">Nova Região Descoberta</span>
                </>
              )}
            </div>

            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-[0.12em] uppercase text-[#f7e7c1] mt-1.5">
              {chapter.region}
            </h2>

            <p className="text-xs uppercase tracking-[0.2em] text-[#b8a991] mt-0.5">
              {chapter.title}
            </p>

            <RpgDivider className="max-w-[220px] mx-auto my-3" />

            <p className="text-xs sm:text-sm italic text-[#e5dccb] leading-relaxed">
              “{chapter.transitionQuote}”
            </p>

            <p className="text-[11px] text-[#b4a99a] mt-2.5">
              <span className="font-display uppercase tracking-[0.14em] text-[#f7de9c] font-bold">
                {chapter.mechanicName}:
              </span>{' '}
              {chapter.mechanicDescription}
            </p>

            {/* Subtle 5-second auto-dismiss indicator */}
            <div className="mt-3.5 h-[2px] w-full bg-white/10 overflow-hidden">
              <div
                key={`${chapterIndex}-${floor}-${isFirstDiscovery ? 'new' : 'seen'}`}
                className="h-full origin-left animate-rpg-timer-drain"
                style={{
                  animationDuration: `${CHAPTER_BANNER_AUTO_DISMISS_MS}ms`,
                  background: `linear-gradient(90deg, ${chapter.accentColor}, #f7de9c)`,
                }}
              />
            </div>
          </div>
        </div>
      </button>
    </div>
  );
};
