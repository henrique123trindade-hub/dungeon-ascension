import { useMemo, useState } from 'react';
import { BIOMES } from '../../game/data/biomes';
import { BOSSES } from '../../game/data/bosses';
import { ELITE_MODIFIER_LIST, ENEMY_LIST } from '../../game/data/enemies';
import { SKILL_LIST, SYNERGIES } from '../../game/data/skills';
import { buildAdminPowerUpCatalog } from '../../game/systems/balance';
import type {
  AdminGameSpeed,
  AdminGameplayFlags,
  AdminStatOverrides,
} from '../../game/systems/adminConfig';
import type {
  EliteModifierId,
  EnemyArchetypeId,
  Rarity,
  RunHUDSnapshot,
  SkillId,
  SynergyId,
  UpgradeOption,
} from '../../game/types';
import {
  AdminBtn,
  AdminNumberInput,
  AdminSection,
  AdminSelect,
  AdminToggle,
  RARITY_OPTIONS,
} from './AdminSharedControls';

export interface AdminActionRunner {
  (category: string, action: string, summary: string, fn: () => void): void;
}

interface CharacterTabProps {
  inRun: boolean;
  hud: RunHUDSnapshot | null;
  flags: AdminGameplayFlags;
  overrides: AdminStatOverrides;
  onUpdateFlags: (partial: Partial<AdminGameplayFlags>, summary: string) => void;
  onUpdateOverrides: (partial: Partial<AdminStatOverrides>, summary: string) => void;
  onResetOverrides: () => void;
  onRunAction: AdminActionRunner;
  getCtrl: () => import('../../game/phaser/PhaserBridge').DungeonController | null;
}

export function AdminCharacterTab({
  inRun,
  hud,
  flags,
  overrides,
  onUpdateFlags,
  onUpdateOverrides,
  onResetOverrides,
  onRunAction,
  getCtrl,
}: CharacterTabProps) {
  const [targetLevel, setTargetLevel] = useState(25);
  const [xpAmount, setXpAmount] = useState(500);

  return (
    <div className="space-y-3">
      {!inRun && (
        <div className="border border-[#f59e0b]/40 bg-[#261a0c] px-3 py-2 text-[11px] text-[#fde68a]">
          Inicie uma partida para manipular o personagem em tempo real.
        </div>
      )}

      <AdminSection
        title="Nível e Experiência"
        right={
          hud ? (
            <span className="font-mono-num text-[11px] text-[#f7de9c]">
              Atual: Nv.{hud.level} · HP {hud.hp}/{hud.maxHp}
            </span>
          ) : null
        }
      >
        <div className="flex flex-wrap gap-1.5">
          <AdminBtn
            disabled={!inRun}
            onClick={() =>
              onRunAction('character', 'level_minus', 'Nível -1', () =>
                getCtrl()?.adminAdjustLevel?.(-1)
              )
            }
          >
            −1 Nível
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('character', 'level_plus', 'Nível +1', () =>
                getCtrl()?.adminAdjustLevel?.(1)
              )
            }
          >
            +1 Nível
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('character', 'level_plus_10', 'Nível +10', () =>
                getCtrl()?.adminAdjustLevel?.(10)
              )
            }
          >
            +10 Níveis
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="emerald"
            onClick={() =>
              onRunAction('character', 'heal_full', 'Vida restaurada 100%', () =>
                getCtrl()?.adminHealFull?.()
              )
            }
          >
            Restaurar 100% HP
          </AdminBtn>
        </div>

        <div className="grid grid-cols-2 gap-2 items-end">
          <div className="flex items-end gap-1.5">
            <div className="flex-1">
              <AdminNumberInput
                label="Definir Nível"
                value={targetLevel}
                min={1}
                max={500}
                onChange={setTargetLevel}
              />
            </div>
            <AdminBtn
              disabled={!inRun}
              tone="arcane"
              onClick={() =>
                onRunAction('character', 'set_level', `Definir nível para ${targetLevel}`, () =>
                  getCtrl()?.adminSetLevel?.(targetLevel)
                )
              }
            >
              Aplicar
            </AdminBtn>
          </div>

          <div className="flex items-end gap-1.5">
            <div className="flex-1">
              <AdminNumberInput
                label="Adicionar EXP"
                value={xpAmount}
                min={1}
                max={5000000}
                step={100}
                onChange={setXpAmount}
              />
            </div>
            <AdminBtn
              disabled={!inRun}
              tone="gold"
              onClick={() =>
                onRunAction('character', 'grant_xp', `Adicionar +${xpAmount} EXP`, () =>
                  getCtrl()?.adminGrantXp?.(xpAmount)
                )
              }
            >
              +EXP
            </AdminBtn>
          </div>
        </div>
      </AdminSection>

      <AdminSection title="Modos de Sobrevivência e Combate">
        <AdminToggle
          label="Imortalidade (God Mode)"
          hint="Ignora todo dano recebido de inimigos, chefes e perigos ambientais."
          checked={flags.godMode}
          disabled={!inRun}
          accent="gold"
          onChange={(v) => onUpdateFlags({ godMode: v }, `God Mode: ${v ? 'ON' : 'OFF'}`)}
        />
        <AdminToggle
          label="Sem Cooldowns / Energia Infinita"
          hint="Zera recarga das habilidades Q/E/R/F e da Esquiva continuamente."
          checked={flags.noCooldowns}
          disabled={!inRun}
          accent="arcane"
          onChange={(v) => onUpdateFlags({ noCooldowns: v }, `Sem Cooldowns: ${v ? 'ON' : 'OFF'}`)}
        />
        <AdminToggle
          label="Abate Instantâneo (One-Shot Kill)"
          hint="Qualquer golpe ou habilidade elimina o alvo imediatamente."
          checked={flags.oneShotKill}
          disabled={!inRun}
          accent="danger"
          onChange={(v) => onUpdateFlags({ oneShotKill: v }, `One-Shot Kill: ${v ? 'ON' : 'OFF'}`)}
        />
      </AdminSection>

      <AdminSection
        title="Modificadores de Atributos e Multiplicadores"
        right={
          <AdminBtn disabled={!inRun} tone="danger" onClick={onResetOverrides}>
            Restaurar Originais
          </AdminBtn>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <AdminNumberInput
            label="Dano Base (+/-)"
            value={overrides.damageBonus}
            step={10}
            onChange={(v) => onUpdateOverrides({ damageBonus: v }, `Dano bônus: ${v}`)}
          />
          <AdminNumberInput
            label="Armadura (+/-)"
            value={overrides.armorBonus}
            step={10}
            onChange={(v) => onUpdateOverrides({ armorBonus: v }, `Armadura bônus: ${v}`)}
          />
          <AdminNumberInput
            label="Resistência (%)"
            value={Math.round(overrides.resistancePct * 100)}
            min={-50}
            max={95}
            step={5}
            suffix="%"
            onChange={(v) =>
              onUpdateOverrides({ resistancePct: v / 100 }, `Resistência bônus: ${v}%`)
            }
          />
          <AdminNumberInput
            label="Vel. Movimento (%)"
            value={Math.round(overrides.moveSpeedPct * 100)}
            min={-50}
            max={300}
            step={10}
            suffix="%"
            onChange={(v) =>
              onUpdateOverrides({ moveSpeedPct: v / 100 }, `Vel. movimento: ${v}%`)
            }
          />
          <AdminNumberInput
            label="Vel. Ataque (%)"
            value={Math.round(overrides.attackSpeedPct * 100)}
            min={-50}
            max={500}
            step={15}
            suffix="%"
            onChange={(v) =>
              onUpdateOverrides({ attackSpeedPct: v / 100 }, `Vel. ataque: ${v}%`)
            }
          />
          <AdminNumberInput
            label="Chance Crítico (%)"
            value={Math.round(overrides.critChancePct * 100)}
            min={-50}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) =>
              onUpdateOverrides({ critChancePct: v / 100 }, `Chance crítico: ${v}%`)
            }
          />
          <AdminNumberInput
            label="Dano Crítico (%)"
            value={Math.round(overrides.critDamagePct * 100)}
            min={-50}
            max={800}
            step={25}
            suffix="%"
            onChange={(v) =>
              onUpdateOverrides({ critDamagePct: v / 100 }, `Dano crítico: ${v}%`)
            }
          />
          <AdminNumberInput
            label="Mult. Dano (×)"
            value={overrides.damageMult}
            min={0.25}
            max={50}
            step={0.5}
            suffix="×"
            onChange={(v) => onUpdateOverrides({ damageMult: v }, `Mult. Dano ×${v}`)}
          />
          <AdminNumberInput
            label="Mult. EXP (×)"
            value={overrides.xpMult}
            min={0.25}
            max={50}
            step={0.5}
            suffix="×"
            onChange={(v) => onUpdateOverrides({ xpMult: v }, `Mult. EXP ×${v}`)}
          />
          <AdminNumberInput
            label="Mult. Ouro (×)"
            value={overrides.goldMult}
            min={0.25}
            max={50}
            step={0.5}
            suffix="×"
            onChange={(v) => onUpdateOverrides({ goldMult: v }, `Mult. Ouro ×${v}`)}
          />
        </div>
      </AdminSection>
    </div>
  );
}

interface SkillsTabProps {
  inRun: boolean;
  hud: RunHUDSnapshot | null;
  unlockAllClassesTemp: boolean;
  onToggleUnlockAllClasses: (next: boolean) => void;
  onRunAction: AdminActionRunner;
  getCtrl: () => import('../../game/phaser/PhaserBridge').DungeonController | null;
}

export function AdminSkillsTab({
  inRun,
  hud,
  unlockAllClassesTemp,
  onToggleUnlockAllClasses,
  onRunAction,
  getCtrl,
}: SkillsTabProps) {
  const [selectedSkill, setSelectedSkill] = useState<SkillId>('fireball');
  const [selectedSynergy, setSelectedSynergy] = useState<SynergyId>(SYNERGIES[0].id);
  const [forcedRarity, setForcedRarity] = useState<Rarity>('mythic');
  const [selectedPowerUpIdx, setSelectedPowerUpIdx] = useState(0);
  const [batchCount, setBatchCount] = useState(5);

  const powerUpCatalog = useMemo(() => buildAdminPowerUpCatalog(forcedRarity), [forcedRarity]);
  const chosenPowerUp: UpgradeOption | undefined =
    powerUpCatalog[selectedPowerUpIdx] ?? powerUpCatalog[0];
  const currentSkillLv = hud?.skills[selectedSkill] ?? 0;

  return (
    <div className="space-y-3">
      <AdminSection title="Classes Secretas (Temporário — Modo Teste)">
        <AdminToggle
          label="Desbloquear Todas as Classes na Seleção"
          hint="Libera temporariamente Slatt, Farid e Baldasso na tela de classes sem gravar no save legítimo."
          checked={unlockAllClassesTemp}
          accent="gold"
          onChange={onToggleUnlockAllClasses}
        />
      </AdminSection>

      <AdminSection
        title="Controle de Habilidades e Evoluções"
        right={
          <span className="font-mono-num text-[11px] text-[#f7de9c]">
            Atual: Nv.{currentSkillLv}
          </span>
        }
      >
        <AdminSelect
          label="Habilidade"
          value={selectedSkill}
          onChange={(v) => setSelectedSkill(v as SkillId)}
          options={SKILL_LIST.map((s) => ({
            value: s.id,
            label: `${s.name} (${s.type === 'active' ? 'Ativa' : 'Passiva'}${s.exclusiveToClass ? ` · ${s.exclusiveToClass}` : ''}) — Nv.${hud?.skills[s.id] ?? 0}/${s.maxLevel}`,
          }))}
        />

        <div className="flex flex-wrap gap-1.5">
          <AdminBtn
            disabled={!inRun}
            onClick={() =>
              onRunAction('skills', 'skill_dec', `${selectedSkill} -1`, () =>
                getCtrl()?.adminSetSkillLevel?.(selectedSkill, Math.max(0, currentSkillLv - 1))
              )
            }
          >
            −1 Nv
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('skills', 'skill_inc', `${selectedSkill} +1`, () =>
                getCtrl()?.adminSetSkillLevel?.(selectedSkill, currentSkillLv + 1)
              )
            }
          >
            +1 Nv
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="arcane"
            onClick={() =>
              onRunAction('skills', 'evolve_4', `${selectedSkill} → Nv.4`, () =>
                getCtrl()?.adminEvolveSkill?.(selectedSkill, 4)
              )
            }
          >
            Evoluir Nv.4
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="arcane"
            onClick={() =>
              onRunAction('skills', 'evolve_7', `${selectedSkill} → Nv.7`, () =>
                getCtrl()?.adminEvolveSkill?.(selectedSkill, 7)
              )
            }
          >
            Evoluir Nv.7
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('skills', 'evolve_10', `${selectedSkill} → Nv.10 MAX`, () =>
                getCtrl()?.adminEvolveSkill?.(selectedSkill, 10)
              )
            }
          >
            Evoluir Nv.10
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="danger"
            onClick={() =>
              onRunAction('skills', 'remove_skill', `Remover ${selectedSkill}`, () =>
                getCtrl()?.adminRemoveSkill?.(selectedSkill)
              )
            }
          >
            Remover
          </AdminBtn>
        </div>

        <div className="pt-1 flex items-end gap-1.5">
          <div className="flex-1">
            <AdminSelect
              label="Desbloquear Sinergia Secreta"
              value={selectedSynergy}
              onChange={(v) => setSelectedSynergy(v as SynergyId)}
              options={SYNERGIES.map((syn) => ({
                value: syn.id,
                label: `${syn.name} (${syn.requiresSkills.join(' + ')})`,
              }))}
            />
          </div>
          <AdminBtn
            disabled={!inRun}
            tone="arcane"
            onClick={() =>
              onRunAction('skills', 'unlock_synergy', `Sinergia: ${selectedSynergy}`, () =>
                getCtrl()?.adminUnlockSynergy?.(selectedSynergy)
              )
            }
          >
            Ativar
          </AdminBtn>
        </div>
      </AdminSection>

      <AdminSection
        title="Power-Ups e Tela de Level-Up"
        right={
          <AdminBtn
            disabled={!inRun}
            tone="danger"
            onClick={() =>
              onRunAction('skills', 'clear_all', 'Resetar skills e upgrades da run', () =>
                getCtrl()?.adminClearSkillsAndUpgrades?.()
              )
            }
          >
            Limpar Build
          </AdminBtn>
        }
      >
        <div className="grid grid-cols-2 gap-2 items-end">
          <AdminSelect
            label="Raridade Forçada"
            value={forcedRarity}
            onChange={(v) => setForcedRarity(v as Rarity)}
            options={RARITY_OPTIONS.map((r) => ({ value: r.value, label: r.label }))}
          />
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            className="w-full"
            onClick={() =>
              onRunAction(
                'skills',
                'open_levelup',
                `Abrir Level-Up forçado (${forcedRarity})`,
                () => getCtrl()?.adminOpenForcedLevelUp?.(forcedRarity)
              )
            }
          >
            Abrir Tela de Level-Up
          </AdminBtn>
        </div>

        <div className="flex items-end gap-1.5">
          <div className="flex-1">
            <AdminSelect
              label="Power-Up Específico"
              value={String(selectedPowerUpIdx)}
              onChange={(v) => setSelectedPowerUpIdx(Number(v))}
              options={powerUpCatalog.map((opt, idx) => ({
                value: String(idx),
                label: `${opt.title} (${opt.subtitle})`,
              }))}
            />
          </div>
          <AdminBtn
            disabled={!inRun || !chosenPowerUp}
            tone="emerald"
            onClick={() => {
              if (!chosenPowerUp) return;
              onRunAction('skills', 'apply_powerup', `Aplicar ${chosenPowerUp.title}`, () =>
                getCtrl()?.adminApplyUpgradeOption?.(chosenPowerUp)
              );
            }}
          >
            Aplicar
          </AdminBtn>
        </div>

        <div className="flex items-end gap-1.5">
          <div className="w-28">
            <AdminNumberInput
              label="Lote Power-Ups"
              value={batchCount}
              min={1}
              max={25}
              onChange={setBatchCount}
            />
          </div>
          <AdminBtn
            disabled={!inRun}
            tone="arcane"
            onClick={() =>
              onRunAction(
                'skills',
                'grant_batch',
                `Aplicar +${batchCount} Power-Ups (${forcedRarity})`,
                () => getCtrl()?.adminGrantMultipleUpgrades?.(batchCount, forcedRarity)
              )
            }
          >
            Aplicar +{batchCount} ({RARITY_OPTIONS.find((r) => r.value === forcedRarity)?.label})
          </AdminBtn>
        </div>
      </AdminSection>
    </div>
  );
}

interface DungeonTabProps {
  inRun: boolean;
  hud: RunHUDSnapshot | null;
  flags: AdminGameplayFlags;
  onUpdateFlags: (partial: Partial<AdminGameplayFlags>, summary: string) => void;
  onRunAction: AdminActionRunner;
  getCtrl: () => import('../../game/phaser/PhaserBridge').DungeonController | null;
}

export function AdminDungeonTab({
  inRun,
  hud,
  flags,
  onUpdateFlags,
  onRunAction,
  getCtrl,
}: DungeonTabProps) {
  const [targetFloor, setTargetFloor] = useState(10);
  const currentFloor = hud?.floor ?? 1;

  return (
    <div className="space-y-3">
      <AdminSection
        title="Navegação de Andares"
        right={
          hud ? (
            <span className="font-mono-num text-[11px] text-[#f7de9c]">
              Andar {hud.floor} · {hud.biomeName}
            </span>
          ) : null
        }
      >
        <div className="flex flex-wrap gap-1.5">
          <AdminBtn
            disabled={!inRun || currentFloor <= 1}
            onClick={() =>
              onRunAction('dungeon', 'prev_floor', `Voltar ao andar ${currentFloor - 1}`, () =>
                getCtrl()?.adminTeleportFloor?.(Math.max(1, currentFloor - 1))
              )
            }
          >
            ← Andar Anterior
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('dungeon', 'next_floor', `Avançar ao andar ${currentFloor + 1}`, () =>
                getCtrl()?.adminTeleportFloor?.(currentFloor + 1)
              )
            }
          >
            Próximo Andar →
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="arcane"
            onClick={() =>
              onRunAction('dungeon', 'open_portal', 'Abrir portal do andar', () =>
                getCtrl()?.adminOpenPortal?.()
              )
            }
          >
            Abrir Portal
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            onClick={() =>
              onRunAction('dungeon', 'reset_floor', `Reiniciar andar ${currentFloor}`, () =>
                getCtrl()?.adminResetFloor?.()
              )
            }
          >
            Reiniciar Andar
          </AdminBtn>
        </div>

        <div className="flex items-end gap-1.5">
          <div className="w-36">
            <AdminNumberInput
              label="Teleportar p/ Andar"
              value={targetFloor}
              min={1}
              max={500}
              onChange={setTargetFloor}
            />
          </div>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('dungeon', 'teleport', `Teleporte -> Andar ${targetFloor}`, () =>
                getCtrl()?.adminTeleportFloor?.(targetFloor)
              )
            }
          >
            Teleportar
          </AdminBtn>
          <div className="flex flex-wrap gap-1 ml-auto">
            {[1, 10, 25, 50, 80, 100, 150].map((fl) => (
              <AdminBtn
                key={fl}
                disabled={!inRun}
                onClick={() =>
                  onRunAction('dungeon', 'teleport_preset', `Teleporte -> Andar ${fl}`, () =>
                    getCtrl()?.adminTeleportFloor?.(fl)
                  )
                }
              >
                {fl}
              </AdminBtn>
            ))}
          </div>
        </div>
      </AdminSection>

      <AdminSection title="Bioma, Dificuldade e Velocidade do Jogo">
        <AdminSelect
          label="Forçar Bioma Específico"
          value={flags.biomeOverride === null ? 'auto' : String(flags.biomeOverride)}
          onChange={(v) => {
            const idx = v === 'auto' ? null : Number(v);
            onUpdateFlags(
              { biomeOverride: idx },
              idx === null ? 'Bioma: Automático' : `Bioma forçado: ${BIOMES[idx]?.name}`
            );
          }}
          options={[
            { value: 'auto', label: 'Automático (conforme o andar)' },
            ...BIOMES.map((b) => ({
              value: String(b.index),
              label: `${b.index + 1}. ${b.name} (Andares ${b.floorRange[0]}–${b.floorRange[1]})`,
            })),
          ]}
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <div className="text-[11px] text-[#bfb5a4] mb-1">Velocidade do Jogo</div>
            <div className="flex gap-1">
              {([0.5, 1, 2, 5] as AdminGameSpeed[]).map((spd) => (
                <AdminBtn
                  key={spd}
                  disabled={!inRun}
                  active={flags.gameSpeed === spd}
                  onClick={() =>
                    onUpdateFlags({ gameSpeed: spd }, `Velocidade do jogo: ${spd}×`)
                  }
                >
                  {spd}×
                </AdminBtn>
              ))}
            </div>
          </div>

          <AdminNumberInput
            label="Multiplicador de Dificuldade (HP/Dano Inimigo)"
            value={flags.difficultyMult}
            min={0.25}
            max={10}
            step={0.25}
            suffix="×"
            onChange={(v) =>
              onUpdateFlags(
                { difficultyMult: Math.max(0.25, Math.min(10, v)) },
                `Dificuldade temporária: ${v}×`
              )
            }
          />
        </div>
      </AdminSection>
    </div>
  );
}

interface EnemiesTabProps {
  inRun: boolean;
  hud: RunHUDSnapshot | null;
  flags: AdminGameplayFlags;
  onUpdateFlags: (partial: Partial<AdminGameplayFlags>, summary: string) => void;
  onRunAction: AdminActionRunner;
  getCtrl: () => import('../../game/phaser/PhaserBridge').DungeonController | null;
}

export function AdminEnemiesTab({
  inRun,
  hud,
  flags,
  onUpdateFlags,
  onRunAction,
  getCtrl,
}: EnemiesTabProps) {
  const [archetype, setArchetype] = useState<EnemyArchetypeId>('goblin');
  const [spawnCount, setSpawnCount] = useState(5);
  const [eliteMod, setEliteMod] = useState<EliteModifierId | 'none'>('none');
  const [bossId, setBossId] = useState<string>(BOSSES[0].id);

  return (
    <div className="space-y-3">
      <AdminSection
        title="Controle de Sala"
        right={
          hud ? (
            <span className="font-mono-num text-[11px] text-[#fca5a5]">
              Vivos/Restantes: {hud.enemiesRemaining}
            </span>
          ) : null
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <AdminBtn
            disabled={!inRun}
            tone="danger"
            onClick={() =>
              onRunAction('enemies', 'kill_all', 'Eliminar todos os inimigos do andar', () => {
                getCtrl()?.adminKillAllEnemies?.();
              })
            }
          >
            Matar Todos os Inimigos
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="arcane"
            onClick={() =>
              onRunAction('enemies', 'open_portal', 'Abrir portal imediatamente', () =>
                getCtrl()?.adminOpenPortal?.()
              )
            }
          >
            Abrir Portal
          </AdminBtn>
        </div>

        <AdminToggle
          label="Congelar Movimento e IA dos Inimigos"
          hint="Imobiliza todos os inimigos e chefes na sala para testar dano, hitbox e skills."
          checked={flags.freezeEnemies}
          disabled={!inRun}
          accent="arcane"
          onChange={(v) =>
            onUpdateFlags({ freezeEnemies: v }, `Congelar inimigos: ${v ? 'ON' : 'OFF'}`)
          }
        />
      </AdminSection>

      <AdminSection title="Invocar Inimigos Específicos">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <AdminSelect
            label="Arquétipo"
            value={archetype}
            onChange={(v) => setArchetype(v as EnemyArchetypeId)}
            options={ENEMY_LIST.map((e) => ({ value: e.id, label: `${e.name} (${e.role})` }))}
          />
          <AdminSelect
            label="Modificador Elite"
            value={eliteMod}
            onChange={(v) => setEliteMod(v as EliteModifierId | 'none')}
            options={[
              { value: 'none', label: 'Normal (Sem Elite)' },
              ...ELITE_MODIFIER_LIST.map((m) => ({ value: m.id, label: `Elite · ${m.name}` })),
            ]}
          />
          <AdminNumberInput
            label="Quantidade"
            value={spawnCount}
            min={1}
            max={25}
            onChange={setSpawnCount}
          />
        </div>
        <AdminBtn
          disabled={!inRun}
          tone="gold"
          onClick={() =>
            onRunAction(
              'enemies',
              'spawn_enemies',
              `Invocar ${spawnCount}× ${archetype}${eliteMod !== 'none' ? ` (${eliteMod})` : ''}`,
              () =>
                getCtrl()?.adminSpawnEnemies?.(
                  archetype,
                  spawnCount,
                  eliteMod === 'none' ? null : eliteMod
                )
            )
          }
        >
          Invocar Inimigos
        </AdminBtn>
      </AdminSection>

      <AdminSection title="Invocar Boss ou Mini-Boss">
        <AdminSelect
          label="Chefe da Torre"
          value={bossId}
          onChange={setBossId}
          options={BOSSES.map((b) => ({
            value: b.id,
            label: `Andar ${b.floorMilestone} · ${b.name}${b.isMegaBoss ? ' [MEGA]' : ''}`,
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <AdminBtn
            disabled={!inRun}
            tone="danger"
            onClick={() =>
              onRunAction('enemies', 'spawn_boss', `Invocar Boss: ${bossId}`, () =>
                getCtrl()?.adminSpawnBoss?.(bossId, false)
              )
            }
          >
            Invocar Boss Completo
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('enemies', 'spawn_miniboss', `Invocar Mini-Boss: ${bossId}`, () =>
                getCtrl()?.adminSpawnBoss?.(bossId, true)
              )
            }
          >
            Invocar como Mini-Boss
          </AdminBtn>
        </div>
      </AdminSection>
    </div>
  );
}
