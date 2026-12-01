import { useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import { CLASSES } from '../game/data/classes';
import { computeLoreCompletion } from '../game/systems/narrativeManager';
import type { PlayerProfileData, SaveData } from '../game/types';
import {
  AchievementsIcon,
  ClassIcon,
  CrystalIcon,
  DungeonTitleCrest,
  HallOfAscendantsIcon,
  PlayIcon,
  ProfileIcon,
  RedeemIcon,
  SettingsIcon,
  ShopIcon,
  StoryIcon,
} from './Icons';
import { AccountMenuTrigger } from './ProfileModal';
import { RpgButton, RpgIconButton } from './ui/RpgPrimitives';

interface TitleScreenProps {
  save: SaveData;
  profile: PlayerProfileData | null;
  authLoading: boolean;
  onStartRun: () => void;
  onOpenClassSelect: () => void;
  onOpenSanctuary: () => void;
  onOpenCodex: () => void;
  onOpenRankings: () => void;
  onOpenArchive: () => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  onOpenRedeemCode: () => void;
  onOpenSettings: () => void;
  hasModalOpen: boolean;
  isAdminVerified?: boolean;
  isAdminPanelOpen?: boolean;
  isTestSandboxActive?: boolean;
  onToggleAdminPanel?: () => void;
}

export function TitleScreen({
  save,
  profile,
  authLoading,
  onStartRun,
  onOpenClassSelect,
  onOpenSanctuary,
  onOpenCodex,
  onOpenRankings,
  onOpenArchive,
  onOpenProfile,
  onOpenAuth,
  onOpenRedeemCode,
  onOpenSettings,
  hasModalOpen,
  isAdminVerified = false,
  isAdminPanelOpen = false,
  isTestSandboxActive = false,
  onToggleAdminPanel,
}: TitleScreenProps) {
  const selectedClass = CLASSES[save.selectedClass];
  const loreStats = computeLoreCompletion(save);

  // Start-handshake: Enter or Space launches the game directly when no sub-modal is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hasModalOpen) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartRun();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasModalOpen, onStartRun]);

  return (
    <main className="fixed inset-0 z-20 flex flex-col justify-between bg-[#0a080f] overflow-hidden">
      {/* Illustrated Dark Fantasy Key-Art Backdrop */}
      <div className="absolute inset-0">
        <img
          src="/src/assets/images/title_bg_1795609213837.jpg"
          alt="Arco monumental da masmorra subterrânea"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        {/* Measured atmospheric scrim keeping left 40% calm for crisp legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(9,7,14,0.94) 0%, rgba(11,8,17,0.82) 40%, rgba(10,8,15,0.34) 72%, rgba(9,7,14,0.52) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, rgba(9,7,14,0.55) 0%, transparent 24%, rgba(9,7,14,0.92) 100%)',
          }}
        />
      </div>

      {/* Top safe margin: Forged meta telemetry & Account/Settings triggers */}
      <div className="relative z-10 flex items-center justify-between gap-4 px-6 sm:px-12 pt-5 text-xs text-[#cfc3b0]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="rpg-bezel-gold-subtle rpg-chamfer-sm p-[1px] rpg-hud-shadow">
            <div className="rpg-chamfer-sm bg-[#110d19]/92 px-3.5 py-2 flex items-center gap-3 font-mono-num min-w-0">
              <span className="flex items-center gap-1.5 text-[#d8b4fe] font-semibold whitespace-nowrap">
                <CrystalIcon className="w-4 h-4" />
                <span>{save.crystals} Cristais</span>
              </span>
              <span className="text-[#c99a45]/60" aria-hidden="true">◆</span>
              <span className="whitespace-nowrap text-[#f2ead9]">
                Melhor Andar: <strong className="text-[#f7de9c]">{save.bestFloor > 0 ? save.bestFloor : '—'}</strong>
              </span>
              {save.ascensionLevel > 0 && (
                <>
                  <span className="text-[#c99a45]/60" aria-hidden="true">◆</span>
                  <span className="text-[#f7de9c] font-semibold whitespace-nowrap">
                    Ascensão {save.ascensionLevel}
                  </span>
                </>
              )}
            </div>
          </div>

          {isAdminVerified && isTestSandboxActive && (
            <div
              data-testid="title-test-mode-badge"
              className="px-2.5 py-1.5 bg-[#2a1019]/95 border border-[#f43f5e]/60 text-[10px] font-mono-num font-bold tracking-[0.14em] uppercase text-[#fda4af] whitespace-nowrap"
            >
              ADMIN — MODO TESTE
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isAdminVerified && onToggleAdminPanel && (
            <button
              type="button"
              data-testid="owner-admin-trigger"
              onClick={onToggleAdminPanel}
              aria-label="Abrir Painel Administrativo (F8)"
              className={`px-3 py-2 flex items-center gap-1.5 border text-[11px] font-mono-num font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                isAdminPanelOpen
                  ? 'bg-[#3b1222] border-[#f43f5e] text-[#fecdd3]'
                  : 'bg-[#1a1123]/95 border-[#c99a45]/60 hover:border-[#f43f5e]/80 text-[#f7de9c]'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-[#f43f5e]" />
              <span>Admin</span>
              <span className="text-[10px] text-[#fda4af]/80">(F8)</span>
            </button>
          )}
          <AccountMenuTrigger
            profile={profile}
            loading={authLoading}
            onOpenProfile={onOpenProfile}
            onOpenAuth={onOpenAuth}
          />
          <RpgIconButton
            size="md"
            onClick={onOpenSettings}
            aria-label="Configurações"
            tooltipTitle="Configurações"
            tooltipDesc="Áudio, qualidade gráfica, controles e modos de conjuração."
            icon={<SettingsIcon className="w-6 h-6" />}
          />
        </div>
      </div>

      {/* Left-third negative space composition: Title Crest + Forged RPG Menu */}
      <div className="relative z-10 flex-1 flex items-center px-6 sm:px-12 lg:px-16">
        <div className="w-full max-w-[448px] flex flex-col items-start">
          <DungeonTitleCrest />

          {/* Active class summary plate */}
          <div className="mt-4 flex items-center gap-3 text-sm">
            <div className="rpg-bezel-gold rpg-chamfer-xs p-[1px]">
              <div
                className="rpg-chamfer-xs w-9 h-9 bg-[#120e1a] flex items-center justify-center"
                style={{ color: selectedClass.accentColor }}
              >
                <ClassIcon classId={selectedClass.id} className="w-5 h-5" />
              </div>
            </div>
            <div className="leading-tight">
              <div className="font-display font-bold text-sm text-[#f7e7c1] tracking-wider uppercase">
                {selectedClass.name}
              </div>
              <div className="text-xs text-[#b7aa97] mt-0.5">{selectedClass.archetype}</div>
            </div>
          </div>

          {/* Primary Start CTA + Forged RPG Navigation Grid */}
          <div className="mt-6 w-full max-w-[368px] flex flex-col gap-2.5">
            <RpgButton
              variant="primary"
              size="lg"
              fullWidth
              data-start="true"
              onClick={onStartRun}
              icon={<PlayIcon className="w-4 h-4" />}
            >
              Entrar na Masmorra
            </RpgButton>

            <div className="grid grid-cols-2 gap-2.5">
              <RpgButton
                variant="secondary"
                size="md"
                fullWidth
                onClick={onOpenClassSelect}
                icon={<ClassIcon classId={selectedClass.id} className="w-4 h-4" />}
              >
                Classes
              </RpgButton>
              <RpgButton
                variant="arcane"
                size="md"
                fullWidth
                onClick={onOpenSanctuary}
                icon={<ShopIcon className="w-4 h-4" />}
              >
                Santuário
              </RpgButton>
              <RpgButton
                variant="secondary"
                size="md"
                fullWidth
                onClick={onOpenCodex}
                icon={<AchievementsIcon className="w-4 h-4" />}
              >
                Códice
              </RpgButton>
              <RpgButton
                variant="secondary"
                size="md"
                fullWidth
                data-testid="menu-profile-btn"
                onClick={onOpenProfile}
                icon={<ProfileIcon className="w-4 h-4" />}
              >
                Perfil
              </RpgButton>
            </div>

            <RpgButton
              variant="gold"
              size="md"
              fullWidth
              data-testid="menu-rankings-btn"
              onClick={onOpenRankings}
              icon={<HallOfAscendantsIcon className="w-4 h-4" />}
            >
              Hall dos Ascendentes
            </RpgButton>

            <div className="grid grid-cols-2 gap-2.5">
              <RpgButton
                variant="secondary"
                size="md"
                fullWidth
                data-testid="menu-archive-btn"
                onClick={onOpenArchive}
                icon={<StoryIcon className="w-4 h-4" />}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <span>Arquivo</span>
                  <span className="font-mono-num text-[11px] text-[#d8b4fe]">· {loreStats.percent}%</span>
                </span>
              </RpgButton>

              <RpgButton
                variant="secondary"
                size="md"
                fullWidth
                data-testid="menu-redeem-code"
                onClick={onOpenRedeemCode}
                icon={<RedeemIcon className="w-4 h-4" />}
              >
                Códigos
              </RpgButton>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom safe margin: Single flat borderless control-hint line */}
      <footer className="relative z-10 px-6 sm:px-12 pb-5">
        <p className="text-xs text-[#a59b8c] tracking-wide hud-text-shadow">
          WASD Mover · Mouse Atacar · Espaço Esquiva · Q E R F Habilidades · I Inventário · Esc Pausa
        </p>
      </footer>
    </main>
  );
}
