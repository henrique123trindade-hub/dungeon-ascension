import { useState } from 'react';
import { CLASSES } from '../game/data/classes';
import { SKILL_LIST, SYNERGIES } from '../game/data/skills';
import {
  LOOT_FILTER_DESCRIPTIONS,
  normalizeLootFilterMode,
} from '../game/systems/equipmentManager';
import type {
  CastMode,
  ClassId,
  LootFilterMode,
  RunSummarySnapshot,
  SettingsData,
  SkillId,
} from '../game/types';
import {
  CrystalIcon,
  PauseIcon,
  PlayIcon,
  RefreshSigilIcon,
  SettingsIcon,
  ShopIcon,
  SkillIcon,
  SkullBossIcon,
} from './Icons';
import {
  RpgButton,
  RpgModalShell,
  RpgPanel,
  RpgSectionLabel,
  RpgStatPlate,
} from './ui/RpgPrimitives';

interface PauseModalProps {
  floor: number;
  biomeName: string;
  level: number;
  kills: number;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  floor,
  biomeName,
  level,
  kills,
  onResume,
  onRestart,
  onOpenSettings,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <RpgModalShell
      title="Pausa"
      subtitle={`Expedição Pausada · Andar ${floor} · ${biomeName}`}
      icon={<PauseIcon className="w-6 h-6" />}
      ariaLabel="Jogo Pausado"
      maxWidthClass="max-w-md"
    >
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-3 gap-2.5">
          <RpgStatPlate label="Andar" value={`${floor}`} />
          <RpgStatPlate label="Nível" value={`${level}`} />
          <RpgStatPlate label="Abates" value={`${kills}`} />
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <RpgButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={onResume}
            icon={<PlayIcon className="w-4 h-4" />}
          >
            Continuar
          </RpgButton>
          <RpgButton
            variant="secondary"
            size="md"
            fullWidth
            onClick={onRestart}
            icon={<RefreshSigilIcon className="w-4 h-4" />}
          >
            Reiniciar Expedição
          </RpgButton>
          <RpgButton
            variant="secondary"
            size="md"
            fullWidth
            onClick={onOpenSettings}
            icon={<SettingsIcon className="w-4 h-4" />}
          >
            Configurações
          </RpgButton>
          <RpgButton variant="ghost" size="md" fullWidth onClick={onReturnTitle}>
            Menu Principal
          </RpgButton>
        </div>
      </div>
    </RpgModalShell>
  );
}

interface GameOverModalProps {
  summary: RunSummarySnapshot;
  bestFloor: number;
  onRetry: () => void;
  onOpenSanctuary: () => void;
  onReturnTitle: () => void;
}

export function GameOverModal({
  summary,
  bestFloor,
  onRetry,
  onOpenSanctuary,
  onReturnTitle,
}: GameOverModalProps) {
  const cls = CLASSES[summary.classId];

  return (
    <RpgModalShell
      title="Fim da Expedição"
      subtitle={`Você Tombou na Masmorra · ${summary.evolutionTitle} (${cls.name})`}
      icon={<SkullBossIcon className="w-7 h-7" />}
      ariaLabel="Fim da Expedição"
      maxWidthClass="max-w-lg"
    >
      <div className="p-5 sm:p-6">
        <p className="text-xs font-mono-num text-[#b7aa97]">
          Andar {summary.floor} · {summary.biomeName}
        </p>

        {summary.isTestMode && (
          <div
            data-testid="gameover-test-mode-banner"
            className="mt-3 px-3.5 py-2.5 bg-[#2a1019] border border-[#f43f5e]/60 text-xs text-[#fda4af]"
          >
            <div className="font-display font-bold tracking-wider uppercase text-[#fecdd3]">
              PARTIDA DE TESTE
            </div>
            <div className="mt-0.5 text-[11px] text-[#fda4af]/90">
              Resultados ignorados no Ranking Global e no progresso legítimo da conta.
            </div>
          </div>
        )}

        {!summary.isTestMode && summary.isNewFloorRecord && (
          <RpgPanel bezel="gold" chamfer="xs" className="mt-3" innerClassName="px-3.5 py-2 text-xs font-mono-num font-bold text-[#f7de9c]">
            ◆ Novo Recorde Pessoal de Andar Alcançado!
          </RpgPanel>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-4">
          <RpgStatPlate
            label="Andar Alcançado"
            value={
              summary.isTestMode
                ? `${summary.floor} (Teste)`
                : `${summary.floor} / Rec. ${Math.max(bestFloor, summary.floor)}`
            }
          />
          <RpgStatPlate label="Nível Final" value={`${summary.level}`} />
          <RpgStatPlate label="Inimigos Abatidos" value={`${summary.kills}`} />
          <RpgStatPlate label="Chefes Derrotados" value={`${summary.bossesKilled}`} />
          <RpgStatPlate
            label="Duração"
            value={`${Math.floor(summary.durationSec / 60)}m ${summary.durationSec % 60}s`}
          />
          <RpgPanel bezel="arcane" chamfer="xs" innerClassName="px-3 py-2.5">
            <div className="text-[10px] uppercase tracking-[0.14em] text-[#d8b4fe]">
              {summary.isTestMode ? 'Cristais (Teste)' : 'Cristais Mantidos'}
            </div>
            <div className="font-mono-num text-base font-bold text-[#f3d4ff] mt-0.5 inline-flex items-center gap-1">
              <CrystalIcon className="w-4 h-4" />
              {summary.isTestMode ? '+0' : `+${summary.crystalsEarned}`}
            </div>
          </RpgPanel>
        </div>

        {summary.bossRemainingPct !== null && (
          <div className="mt-3 text-xs font-mono-num text-[#fca5a5]">
            Vida restante do Chefe ao cair: {summary.bossRemainingPct}%
          </div>
        )}

        {summary.activeSynergies.length > 0 && (
          <div className="mt-3 text-xs text-[#cfc3b0]">
            Sinergias ativas:{' '}
            <span className="text-[#e9d5ff] font-medium">
              {summary.activeSynergies
                .map((id) => SYNERGIES.find((s) => s.id === id)?.name ?? id)
                .join(' · ')}
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <RpgButton
            variant="primary"
            size="lg"
            fullWidth
            data-start="true"
            onClick={onRetry}
            icon={<PlayIcon className="w-4 h-4" />}
          >
            Tentar Novamente
          </RpgButton>
          <div className="grid grid-cols-2 gap-2.5">
            <RpgButton
              variant="arcane"
              size="md"
              fullWidth
              onClick={onOpenSanctuary}
              icon={<ShopIcon className="w-4 h-4" />}
            >
              Santuário
            </RpgButton>
            <RpgButton variant="ghost" size="md" fullWidth onClick={onReturnTitle}>
              Menu Principal
            </RpgButton>
          </div>
        </div>
      </div>
    </RpgModalShell>
  );
}

interface SettingsModalProps {
  settings: SettingsData;
  unlockedSecretClasses?: ClassId[];
  isCloudAccount?: boolean;
  onUpdate: (next: SettingsData) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  unlockedSecretClasses = [],
  isCloudAccount = false,
  onUpdate,
  onResetSave,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [showPerSkillCast, setShowPerSkillCast] = useState(false);
  const activeSkills = SKILL_LIST.filter(
    (s) =>
      s.type === 'active' &&
      (!s.exclusiveToClass || unlockedSecretClasses.includes(s.exclusiveToClass))
  );

  const setSkillMode = (skillId: SkillId, mode: CastMode | 'default') => {
    const nextMap = { ...(settings.skillCastModes ?? {}) };
    if (mode === 'default') {
      delete nextMap[skillId];
    } else {
      nextMap[skillId] = mode;
    }
    onUpdate({ ...settings, skillCastModes: nextMap });
  };

  return (
    <RpgModalShell
      title="Configurações"
      subtitle="Áudio, Gráficos, Mira e Conjuração"
      icon={<SettingsIcon className="w-6 h-6" />}
      ariaLabel="Configurações"
      maxWidthClass="max-w-xl"
      heightClass="max-h-[88vh]"
      zIndexClass="z-50"
      onClose={onClose}
    >
      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-4 text-sm">
        {/* Audio Controls */}
        <div className="space-y-3">
          <RpgSectionLabel>Áudio</RpgSectionLabel>

          <div>
            <div className="flex justify-between text-xs text-[#cfc3b0] mb-1.5">
              <label htmlFor="vol-master">Volume Geral</label>
              <span className="font-mono-num text-[#f7de9c]">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              id="vol-master"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => onUpdate({ ...settings, masterVolume: Number(e.target.value) })}
              className="w-full accent-[#d4a64a]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#cfc3b0] mb-1.5">
              <label htmlFor="vol-sfx">Efeitos Sonoros</label>
              <span className="font-mono-num text-[#f7de9c]">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              id="vol-sfx"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => onUpdate({ ...settings, sfxVolume: Number(e.target.value) })}
              className="w-full accent-[#d4a64a]"
            />
          </div>

          <ToggleRow
            label="Música e Ruídos de Fundo da Masmorra"
            description="Trilha e ambiência contínua da masmorra (independente dos efeitos sonoros de combate)."
            checked={!settings.ambientMuted}
            activeLabel="Ativo"
            inactiveLabel="Silenciado"
            testId="settings-toggle-ambient-muted"
            onChange={(enabled) => onUpdate({ ...settings, ambientMuted: !enabled })}
          />

          <ToggleRow
            label="Áudio Geral do Jogo"
            description="Controla todo o som do jogo, incluindo efeitos e música de fundo (atalho M)."
            checked={!settings.muted}
            activeLabel="Ativo"
            inactiveLabel="Silenciado"
            testId="settings-toggle-muted"
            onChange={(enabled) => onUpdate({ ...settings, muted: !enabled })}
          />
        </div>

        <div className="flex items-center justify-between pt-3 pb-2 border-t border-[#c99a45]/20">
          <span className="text-[#e0d6c4]">Qualidade Gráfica</span>
          <div className="flex gap-1.5">
            {(['low', 'medium', 'high'] as const).map((q) => (
              <RpgButton
                key={q}
                size="sm"
                variant="secondary"
                active={settings.graphicsQuality === q}
                onClick={() => onUpdate({ ...settings, graphicsQuality: q })}
              >
                {q === 'low' ? 'Baixo' : q === 'medium' ? 'Médio' : 'Alto'}
              </RpgButton>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between py-1">
          <span className="text-[#e0d6c4]">Controles Móveis na Tela</span>
          <div className="flex gap-1.5">
            {(['auto', 'on', 'off'] as const).map((m) => (
              <RpgButton
                key={m}
                size="sm"
                variant="secondary"
                active={settings.mobileControls === m}
                onClick={() => onUpdate({ ...settings, mobileControls: m })}
              >
                {m === 'auto' ? 'Auto' : m === 'on' ? 'Ativo' : 'Oculto'}
              </RpgButton>
            ))}
          </div>
        </div>

        <ToggleRow
          label="Tremor de Câmera em Impactos"
          checked={settings.screenShake}
          onChange={(v) => onUpdate({ ...settings, screenShake: v })}
        />
        <ToggleRow
          label="Números de Dano Flutuantes"
          checked={settings.damageNumbers}
          onChange={(v) => onUpdate({ ...settings, damageNumbers: v })}
        />
        <ToggleRow
          label="Pular transições de capítulo já vistas"
          checked={Boolean(settings.skipRepeatedTransitions)}
          onChange={(v) => onUpdate({ ...settings, skipRepeatedTransitions: v })}
        />

        {/* Equipment Pickup Filter & Auto-Sell */}
        <div className="pt-3 border-t border-[#c99a45]/25 space-y-2.5">
          <RpgSectionLabel>Filtro de Coleta de Equipamentos</RpgSectionLabel>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1">
            <div>
              <div className="text-[#e0d6c4]">Modo de Coleta no Chão</div>
              <div className="text-[11px] text-[#9a9083]">
                {LOOT_FILTER_DESCRIPTIONS[normalizeLootFilterMode(settings.lootFilterMode)]}
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              {(
                [
                  ['normal', 'Normal'],
                  ['smart', 'Inteligente'],
                  ['auto_sell', 'Venda Auto'],
                ] as Array<[LootFilterMode, string]>
              ).map(([mode, label]) => {
                const activeMode = normalizeLootFilterMode(settings.lootFilterMode);
                return (
                  <RpgButton
                    key={mode}
                    size="sm"
                    variant={mode === 'auto_sell' && activeMode === mode ? 'gold' : 'secondary'}
                    active={activeMode === mode}
                    data-testid={`settings-loot-filter-${mode}`}
                    onClick={() => onUpdate({ ...settings, lootFilterMode: mode })}
                  >
                    {label}
                  </RpgButton>
                );
              })}
            </div>
          </div>
        </div>

        {/* Combat, Targeting & Cast Modes */}
        <div className="pt-3 border-t border-[#c99a45]/25 space-y-3">
          <RpgSectionLabel>Mira, Ataque Automático e Conjuração</RpgSectionLabel>

          <ToggleRow
            label="Ataque Automático (prioriza direção da mira)"
            checked={settings.autoAttack}
            onChange={(v) => onUpdate({ ...settings, autoAttack: v })}
          />
          <ToggleRow
            label="Exibir Alcance do Ataque Básico"
            checked={settings.showAttackRange}
            onChange={(v) => onUpdate({ ...settings, showAttackRange: v })}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1">
            <div>
              <div className="text-[#e0d6c4]">Modo de Conjuração Padrão</div>
              <div className="text-[11px] text-[#9a9083]">
                {settings.defaultCastMode === 'quick_indicator'
                  ? 'Segure a tecla para pré-visualizar; solte para conjurar.'
                  : settings.defaultCastMode === 'normal'
                    ? 'Tecla mostra o indicador; clique esquerdo conjura; Esc/Dir. cancela.'
                    : 'Tecla conjura imediatamente na direção do cursor.'}
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              {(
                [
                  ['normal', 'Normal'],
                  ['quick', 'Rápido'],
                  ['quick_indicator', 'Indicador'],
                ] as Array<[CastMode, string]>
              ).map(([mode, label]) => (
                <RpgButton
                  key={mode}
                  size="sm"
                  variant="secondary"
                  active={settings.defaultCastMode === mode}
                  onClick={() => onUpdate({ ...settings, defaultCastMode: mode })}
                >
                  {label}
                </RpgButton>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-[#e0d6c4]">Modo da Esquiva (Espaço)</span>
            <div className="flex gap-1">
              {(
                [
                  ['normal', 'Normal'],
                  ['quick', 'Rápido'],
                  ['quick_indicator', 'Indicador'],
                ] as Array<[CastMode, string]>
              ).map(([mode, label]) => (
                <RpgButton
                  key={mode}
                  size="sm"
                  variant="secondary"
                  active={settings.dashCastMode === mode}
                  onClick={() => onUpdate({ ...settings, dashCastMode: mode })}
                >
                  {label}
                </RpgButton>
              ))}
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowPerSkillCast((prev) => !prev)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#15111f] hover:bg-[#221a33] border border-[#c99a45]/35 text-xs text-[#f2ead9] cursor-pointer transition-colors"
            >
              <span>
                Conjuração Individual por Habilidade ({Object.keys(settings.skillCastModes ?? {}).length} personalizadas)
              </span>
              <span className="font-mono-num text-[#f7de9c] font-bold">{showPerSkillCast ? '−' : '+'}</span>
            </button>

            {showPerSkillCast && (
              <div className="mt-2 space-y-1.5 border border-[#c99a45]/25 bg-[#0c0a13] p-3">
                {activeSkills.map((sk) => {
                  const current = settings.skillCastModes?.[sk.id] ?? 'default';
                  return (
                    <div
                      key={sk.id}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-white/5 last:border-b-0"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <SkillIcon skillId={sk.id} framed className="w-6 h-6" />
                        <span className="truncate font-medium" style={{ color: sk.color }}>
                          {sk.name}
                        </span>
                      </span>
                      <div className="flex gap-1 shrink-0">
                        {(
                          [
                            ['default', 'Padrão'],
                            ['normal', 'Normal'],
                            ['quick', 'Rápido'],
                            ['quick_indicator', 'Indic.'],
                          ] as Array<[CastMode | 'default', string]>
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSkillMode(sk.id, mode)}
                            className={`px-2 py-0.5 text-[11px] border cursor-pointer transition-colors ${
                              current === mode
                                ? 'bg-[#4f1e88] text-white border-[#f7de9c] font-bold'
                                : 'bg-[#120f1a] text-[#9a9083] border-white/15 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#c99a45]/25 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#9a9083]">
            {isCloudAccount
              ? 'Progresso sincronizado na sua conta na nuvem'
              : 'Dados salvos localmente no navegador'}
          </span>
          {!confirmReset ? (
            <RpgButton variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
              Apagar Progresso
            </RpgButton>
          ) : (
            <div className="flex items-center gap-2">
              <RpgButton variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                Cancelar
              </RpgButton>
              <RpgButton
                variant="danger"
                size="sm"
                onClick={() => {
                  setConfirmReset(false);
                  onResetSave();
                }}
              >
                Confirmar Exclusão
              </RpgButton>
            </div>
          )}
        </div>
      </div>
    </RpgModalShell>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  activeLabel = 'Ativo',
  inactiveLabel = 'Inativo',
  testId,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
  testId?: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="min-w-0">
        <div className="text-[#e0d6c4]">{label}</div>
        {description && (
          <div className="text-[11px] text-[#9a9083] leading-snug mt-0.5">{description}</div>
        )}
      </div>
      <RpgButton
        size="sm"
        variant={checked ? 'arcane' : 'ghost'}
        active={checked}
        role="switch"
        aria-checked={checked}
        data-testid={testId}
        className="shrink-0"
        onClick={() => onChange(!checked)}
      >
        {checked ? activeLabel : inactiveLabel}
      </RpgButton>
    </div>
  );
}
