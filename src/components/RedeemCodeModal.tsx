import { useEffect, useRef, useState } from 'react';
import { CLASSES } from '../game/data/classes';
import { matchesSecretCodeEntry, SECRET_CODES, type SecretCodeDef } from '../game/data/secretCodes';
import { SKILLS } from '../game/data/skills';
import type { RedeemCodeResult } from '../game/systems/secretCodeManager';
import type { ClassId } from '../game/types';
import { CheckIcon, ClassIcon, RedeemIcon, SkillIcon, WarningIcon } from './Icons';
import { RpgButton, RpgModalShell, RpgPanel, RpgSectionLabel } from './ui/RpgPrimitives';

interface RedeemCodeModalProps {
  redeemedCodes: string[];
  onRedeem: (rawCode: string) => Promise<RedeemCodeResult>;
  onPlayClass: (classId: ClassId) => void;
  onOpenClasses: (selectClassId?: ClassId) => void;
  onClose: () => void;
}

export function RedeemCodeModal({
  redeemedCodes,
  onRedeem,
  onPlayClass,
  onOpenClasses,
  onClose,
}: RedeemCodeModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    status: RedeemCodeResult['status'];
    message: string;
  } | null>(null);
  const [unlockedDef, setUnlockedDef] = useState<SecretCodeDef | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await onRedeem(codeInput);
      setFeedback({ status: res.status, message: res.message });
      if (res.status === 'success' && res.codeDef) {
        setCodeInput('');
        setUnlockedDef(res.codeDef);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const unlockedClass =
    unlockedDef?.reward.type === 'unlock_class' ? CLASSES[unlockedDef.reward.classId] : null;

  const slotKeys = ['Q', 'E', 'R', 'F'];

  return (
    <RpgModalShell
      title="Resgatar Código"
      subtitle="Relíquias & Selos Secretos"
      icon={<RedeemIcon className="w-6 h-6" />}
      ariaLabel="Resgatar código secreto"
      maxWidthClass="max-w-xl"
      heightClass="max-h-[90vh]"
      onClose={onClose}
    >
      {/* Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-4">
        <p className="text-xs text-[#b8afa1] leading-relaxed">
          Insira um código secreto para desbloquear recompensas permanentes vinculadas à sua conta.
        </p>

        {/* Status Feedback (always immediately visible above reveal panel) */}
        {feedback && (
          <RpgPanel
            bezel={
              feedback.status === 'success'
                ? 'gold'
                : feedback.status === 'already_redeemed'
                  ? 'arcane'
                  : 'crimson'
            }
            chamfer="xs"
            innerClassName={`px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5 ${
              feedback.status === 'success'
                ? 'text-[#dcfce7]'
                : feedback.status === 'already_redeemed'
                  ? 'text-[#fde68a]'
                  : 'text-[#fecaca]'
            }`}
          >
            <div
              data-testid="secret-code-feedback"
              data-status={feedback.status}
              role="status"
              className="flex items-start gap-2.5 w-full"
            >
              {feedback.status === 'success' ? (
                <CheckIcon className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
              ) : (
                <WarningIcon
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    feedback.status === 'already_redeemed' ? 'text-[#facc15]' : 'text-[#f87171]'
                  }`}
                />
              )}
              <span>{feedback.message}</span>
            </div>
          </RpgPanel>
        )}

        {/* Special Unlock Celebration Panel */}
        {unlockedDef &&
          unlockedClass &&
          (() => {
            const theme = unlockedDef.theme;
            const themeStyles =
              theme === 'tricolor'
                ? {
                    containerClass:
                      'border-[#38bdf8]/75 bg-[#0e1522] animate-secret-unlock-tricolor',
                    glow: 'radial-gradient(circle at 50% 16%, rgba(56,189,248,0.28) 0%, rgba(14,165,233,0.10) 44%, transparent 74%)',
                    ringClass: 'border-[#38bdf8]/85',
                    crestBoxClass:
                      'border-[#0ea5e9] bg-[#0a0f18] shadow-[0_0_26px_rgba(14,165,233,0.45)]',
                    subtitleClass: 'text-[#38bdf8]',
                    titleClass: 'text-[#f0f9ff]',
                    badgeClass: 'text-[#38bdf8]',
                    cardBorderClass: 'border-[#38bdf8]/28',
                    playBtnVariant: 'arcane' as const,
                    stripes: ['#0ea5e9', '#0f172a', '#f8fafc'],
                  }
                : theme === 'colorado'
                  ? {
                      containerClass:
                        'border-[#ef4444]/80 bg-[#1d0e11] animate-secret-unlock-colorado',
                      glow: 'radial-gradient(circle at 50% 16%, rgba(239,68,68,0.32) 0%, rgba(249,115,22,0.12) 44%, transparent 74%)',
                      ringClass: 'border-[#f87171]/90',
                      crestBoxClass:
                        'border-[#dc2626] bg-[#14090b] shadow-[0_0_28px_rgba(220,38,38,0.5)]',
                      subtitleClass: 'text-[#f87171]',
                      titleClass: 'text-[#fff1f2]',
                      badgeClass: 'text-[#f87171]',
                      cardBorderClass: 'border-[#ef4444]/30',
                      playBtnVariant: 'danger' as const,
                      stripes: ['#dc2626', '#f8fafc', '#991b1b'],
                    }
                  : {
                      containerClass: 'border-[#f59e0b]/70 bg-[#17131e] animate-secret-unlock',
                      glow: 'radial-gradient(circle at 50% 18%, rgba(245,158,11,0.22) 0%, rgba(212,166,74,0.06) 44%, transparent 72%)',
                      ringClass: 'border-[#facc15]/80',
                      crestBoxClass:
                        'border-[#f59e0b] bg-[#0e0c14] shadow-[0_0_24px_rgba(245,158,11,0.35)]',
                      subtitleClass: 'text-[#f59e0b]',
                      titleClass: 'text-[#fef08a]',
                      badgeClass: 'text-[#f59e0b]',
                      cardBorderClass: 'border-[#d4a64a]/25',
                      playBtnVariant: 'gold' as const,
                      stripes: ['#f59e0b', '#d4a64a', '#fef08a'],
                    };

            return (
              <div
                key={unlockedDef.code}
                data-testid="secret-unlock-celebration"
                data-unlock-theme={theme}
                className={`relative overflow-hidden rpg-chamfer-md border p-5 ${themeStyles.containerClass}`}
              >
                {/* Top themed banner stripes */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 inset-x-0 h-1.5 flex animate-secret-stripe-sweep"
                >
                  {themeStyles.stripes.map((hex, i) => (
                    <span key={i} className="flex-1 h-full" style={{ backgroundColor: hex }} />
                  ))}
                </div>

                {/* Radial atmospheric glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ background: themeStyles.glow }}
                />

                <div className="relative z-10 flex flex-col items-center text-center pt-1">
                  <div className="relative flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className={`absolute w-16 h-16 rpg-chamfer-sm border animate-secret-ring ${themeStyles.ringClass}`}
                    />
                    <div
                      className={`w-16 h-16 rpg-chamfer-sm flex items-center justify-center border-2 ${themeStyles.crestBoxClass}`}
                      style={{ color: unlockedClass.accentColor }}
                    >
                      <ClassIcon classId={unlockedClass.id} className="w-10 h-10" />
                    </div>
                  </div>

                  <div
                    className={`mt-3 text-[11px] font-mono-num uppercase tracking-[0.22em] ${themeStyles.subtitleClass}`}
                  >
                    {unlockedDef.subtitle}
                  </div>
                  <h3
                    className={`font-display text-2xl font-bold tracking-wider mt-1 ${themeStyles.titleClass}`}
                  >
                    {unlockedClass.name}
                  </h3>
                  <p className="text-xs text-[#c7bfb2] mt-1">{unlockedClass.archetype}</p>
                  <p className="text-xs text-[#b8afa1] leading-relaxed mt-3 max-w-md">
                    {unlockedDef.description}
                  </p>

                  {/* Skill preview grid */}
                  <div className="w-full mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                    {unlockedClass.startingSkills.map((sid, idx) => {
                      const sk = SKILLS[sid];
                      const badge = sk.type === 'active' ? slotKeys[idx] ?? 'A' : 'Passiva';
                      return (
                        <div
                          key={sid}
                          className={`p-2.5 rpg-chamfer-xs bg-[#100e16]/95 border ${themeStyles.cardBorderClass} flex items-start gap-2.5 ${
                            sk.type === 'passive' ? 'sm:col-span-2' : ''
                          }`}
                        >
                          <SkillIcon
                            skillId={sid}
                            framed
                            level={1}
                            rarity="legendary"
                            className="w-9 h-9 mt-0.5"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[10px] font-mono-num font-bold uppercase ${themeStyles.badgeClass}`}
                              >
                                [{badge}]
                              </span>
                              <span className="text-xs font-semibold text-[#f4efe6] truncate">
                                {sk.name}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#9c9487] mt-0.5 leading-snug">
                              {sk.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="w-full mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                    <RpgButton
                      variant={themeStyles.playBtnVariant}
                      size="md"
                      data-testid="secret-play-unlocked"
                      onClick={() => onPlayClass(unlockedClass.id)}
                    >
                      Jogar como {unlockedClass.name}
                    </RpgButton>
                    <RpgButton
                      variant="secondary"
                      size="md"
                      data-testid="secret-view-classes"
                      onClick={() => onOpenClasses(unlockedClass.id)}
                    >
                      Ver em Classes
                    </RpgButton>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* Code Redemption Form */}
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <label
            htmlFor="secret-code-field"
            className="block text-xs font-display font-bold uppercase tracking-[0.16em] text-[#e5bd6c]"
          >
            Código Secreto
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              ref={inputRef}
              id="secret-code-field"
              data-testid="secret-code-input"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Digite o código aqui..."
              autoComplete="off"
              spellCheck={false}
              maxLength={48}
              className="rpg-input flex-1 px-3.5 py-2.5 text-sm font-mono-num"
            />
            <RpgButton
              type="submit"
              variant="gold"
              size="md"
              data-testid="secret-code-submit"
              disabled={submitting}
            >
              {submitting ? 'Validando...' : 'Resgatar'}
            </RpgButton>
          </div>
        </form>

        {/* Previously Redeemed Summary */}
        {redeemedCodes.length > 0 && (
          <div className="pt-3 border-t border-[#c99a45]/20">
            <RpgSectionLabel className="mb-2.5">
              Códigos Resgatados ({redeemedCodes.length})
            </RpgSectionLabel>
            <div className="space-y-2">
              {redeemedCodes.map((code) => {
                const def = SECRET_CODES.find((c) => matchesSecretCodeEntry(code, c));
                return (
                  <RpgPanel
                    key={code}
                    bezel="iron"
                    chamfer="xs"
                    innerClassName="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-display font-bold text-[#f7e7c1]">
                      {def ? def.title : code}
                    </span>
                    <span className="text-[#a79c8e]">
                      {def ? def.subtitle : 'Recompensa resgatada'}
                    </span>
                  </RpgPanel>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </RpgModalShell>
  );
}
