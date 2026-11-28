import type { ActiveEventPayload } from '../game/types';
import { GoldCoinIcon, StoryIcon } from './Icons';
import { RpgModalShell } from './ui/RpgPrimitives';

interface EventModalProps {
  event: ActiveEventPayload;
  onSelectChoice: (choiceId: string) => void;
}

export function EventModal({ event, onSelectChoice }: EventModalProps) {
  return (
    <RpgModalShell
      title={event.title}
      subtitle="Evento da Masmorra"
      icon={<StoryIcon className="w-6 h-6" />}
      ariaLabel={event.title}
      maxWidthClass="max-w-xl"
      heightClass="max-h-[88vh]"
    >
      <div className="p-5 sm:p-6 overflow-y-auto custom-scroll">
        <p className="text-sm text-[#d7ccb8] leading-relaxed">{event.description}</p>

        <div className="mt-5 flex flex-col gap-3">
          {event.choices.map((ch) => (
            <button
              key={ch.id}
              type="button"
              disabled={ch.disabled}
              onClick={() => onSelectChoice(ch.id)}
              className={`group w-full text-left rpg-chamfer-sm p-[1.5px] transition-all duration-150 ${
                ch.disabled
                  ? 'rpg-bezel-disabled opacity-45 cursor-not-allowed'
                  : 'rpg-bezel-gold-subtle hover:rpg-bezel-arcane cursor-pointer'
              }`}
            >
              <span
                className={`rpg-chamfer-sm block p-4 w-full transition-colors ${
                  ch.disabled
                    ? 'bg-[#110e17]'
                    : 'bg-gradient-to-b from-[#1a1526] to-[#110d19] group-hover:from-[#2d174c] group-hover:to-[#180d2a]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[#f7de9c] tracking-wide group-hover:text-white">
                    {ch.label}
                  </span>
                  {ch.costGold !== undefined && (
                    <span className="inline-flex items-center gap-1 font-mono-num text-xs text-[#facc15] shrink-0">
                      <GoldCoinIcon className="w-3.5 h-3.5" />
                      {ch.costGold} Ouro
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#c7bdb0] mt-1.5 leading-relaxed">{ch.detail}</p>
                {(ch.rewardText || ch.riskText) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-mono-num">
                    {ch.rewardText && <span className="text-[#4ade80]">{ch.rewardText}</span>}
                    {ch.riskText && <span className="text-[#f87171]">{ch.riskText}</span>}
                  </div>
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
    </RpgModalShell>
  );
}
