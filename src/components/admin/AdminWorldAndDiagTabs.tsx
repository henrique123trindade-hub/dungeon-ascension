import { useMemo, useState } from 'react';
import { BOSSES } from '../../game/data/bosses';
import { CHAPTERS, MEMORY_FRAGMENTS, type CinematicDef } from '../../game/data/lore';
import { EQUIPMENT_SLOT_LABELS } from '../../game/systems/balance';
import {
  simulateDropProbabilities,
  type AdminAuditClientEntry,
  type AdminDebugOverlays,
  type AdminDiagnosticsSnapshot,
} from '../../game/systems/adminConfig';
import { normalizeLootFilterMode } from '../../game/systems/equipmentManager';
import type {
  EquipmentSlot,
  LootFilterMode,
  Rarity,
  RunHUDSnapshot,
  SaveData,
} from '../../game/types';
import type { AdminActionRunner } from './AdminCombatTabs';
import {
  AdminBtn,
  AdminMetricCell,
  AdminNumberInput,
  AdminSection,
  AdminSelect,
  AdminToggle,
  RARITY_OPTIONS,
} from './AdminSharedControls';

const EQUIPMENT_SLOTS: EquipmentSlot[] = [
  'weapon',
  'armor',
  'helmet',
  'boots',
  'ring',
  'amulet',
  'artifact',
];

interface EquipmentTabProps {
  inRun: boolean;
  hud: RunHUDSnapshot | null;
  lootFilterMode: LootFilterMode;
  onChangeLootFilter: (mode: LootFilterMode) => void;
  onRunAction: AdminActionRunner;
  getCtrl: () => import('../../game/phaser/PhaserBridge').DungeonController | null;
}

export function AdminEquipmentTab({
  inRun,
  hud,
  lootFilterMode,
  onChangeLootFilter,
  onRunAction,
  getCtrl,
}: EquipmentTabProps) {
  const [slot, setSlot] = useState<EquipmentSlot>('weapon');
  const [rarity, setRarity] = useState<Rarity>('mythic');
  const [floorLevel, setFloorLevel] = useState(hud?.floor ?? 10);
  const [upgradeLevel, setUpgradeLevel] = useState(0);
  const [customName, setCustomName] = useState('');
  const [customDmg, setCustomDmg] = useState(0);
  const [customHp, setCustomHp] = useState(0);
  const [customArmor, setCustomArmor] = useState(0);
  const [customCritPct, setCustomCritPct] = useState(0);
  const [exclusive, setExclusive] = useState(false);

  const spawnGear = (dest: 'inventory' | 'ground' | 'equip') => {
    onRunAction(
      'equipment',
      `spawn_${dest}`,
      `Gerar ${slot} (${rarity}, Nv.${floorLevel}, +${upgradeLevel}) -> ${dest}`,
      () => {
        getCtrl()?.adminSpawnCustomEquipment?.(
          {
            slot,
            rarity,
            floorLevel,
            upgradeLevel,
            customName: customName.trim() || undefined,
            exclusive,
            customStats: {
              damage: customDmg > 0 ? customDmg : undefined,
              maxHp: customHp > 0 ? customHp : undefined,
              armor: customArmor > 0 ? customArmor : undefined,
              critChance: customCritPct > 0 ? customCritPct / 100 : undefined,
            },
          },
          dest
        );
      }
    );
  };

  return (
    <div className="space-y-3">
      <AdminSection
        title="Forja de Equipamento Personalizado"
        right={
          hud ? (
            <span className="font-mono-num text-[11px] text-[#f7de9c]">
              Inventário: {hud.inventory.length}/32
            </span>
          ) : null
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <AdminSelect
            label="Tipo / Slot"
            value={slot}
            onChange={(v) => setSlot(v as EquipmentSlot)}
            options={EQUIPMENT_SLOTS.map((s) => ({ value: s, label: EQUIPMENT_SLOT_LABELS[s] }))}
          />
          <AdminSelect
            label="Raridade"
            value={rarity}
            onChange={(v) => setRarity(v as Rarity)}
            options={RARITY_OPTIONS.map((r) => ({ value: r.value, label: r.label }))}
          />
          <AdminNumberInput
            label="Nível / Andar"
            value={floorLevel}
            min={1}
            max={250}
            onChange={setFloorLevel}
          />
          <AdminNumberInput
            label="Aprimoramento (+)"
            value={upgradeLevel}
            min={0}
            max={15}
            onChange={setUpgradeLevel}
          />
        </div>

        <label className="flex flex-col gap-1 text-[11px] text-[#bfb5a4]">
          <span>Nome Personalizado (opcional)</span>
          <input
            type="text"
            value={customName}
            maxLength={48}
            placeholder="Deixe vazio para nome procedural..."
            onChange={(e) => setCustomName(e.target.value)}
            className="w-full bg-[#0b0812] border border-[#c99a45]/30 focus:border-[#f7de9c] px-2 py-1 text-xs text-[#f7f1e5] outline-none"
          />
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <AdminNumberInput label="Dano Custom (0=auto)" value={customDmg} min={0} onChange={setCustomDmg} />
          <AdminNumberInput label="Vida Custom (0=auto)" value={customHp} min={0} onChange={setCustomHp} />
          <AdminNumberInput label="Armadura Custom" value={customArmor} min={0} onChange={setCustomArmor} />
          <AdminNumberInput
            label="Crítico Custom (%)"
            value={customCritPct}
            min={0}
            max={100}
            suffix="%"
            onChange={setCustomCritPct}
          />
        </div>

        <AdminToggle
          label="Marcar como Exclusivo (protegido contra venda automática)"
          checked={exclusive}
          accent="gold"
          onChange={setExclusive}
        />

        <div className="flex flex-wrap gap-1.5">
          <AdminBtn disabled={!inRun} tone="gold" onClick={() => spawnGear('inventory')}>
            Adicionar ao Inventário
          </AdminBtn>
          <AdminBtn disabled={!inRun} tone="arcane" onClick={() => spawnGear('ground')}>
            Dropar no Chão
          </AdminBtn>
          <AdminBtn disabled={!inRun} tone="emerald" onClick={() => spawnGear('equip')}>
            Gerar e Equipar
          </AdminBtn>
        </div>
      </AdminSection>

      <AdminSection title="Inventário, Aprimoramento e Filtros de Coleta">
        <div className="flex flex-wrap gap-1.5">
          <AdminBtn
            disabled={!inRun}
            onClick={() =>
              onRunAction('equipment', 'fill_inv', 'Encher inventário de teste (32/32)', () => {
                getCtrl()?.adminFillTestInventory?.();
              })
            }
          >
            Encher Inventário (32)
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="danger"
            onClick={() =>
              onRunAction('equipment', 'clear_inv', 'Esvaziar inventário de teste', () => {
                getCtrl()?.adminClearInventory?.();
              })
            }
          >
            Limpar Inventário
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('equipment', 'upgrade_all_max', 'Aprimorar equipados para +15', () => {
                getCtrl()?.adminUpgradeAllEquipped?.(15);
              })
            }
          >
            Equipados +15 MAX
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="emerald"
            onClick={() =>
              onRunAction('equipment', 'test_sell_inferior', 'Executar venda de inferiores', () => {
                getCtrl()?.sellInferiorItems?.();
              })
            }
          >
            Testar Vender Inferiores
          </AdminBtn>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-[#bfb5a4]">Filtro de Coleta Ativo:</span>
          <div className="flex gap-1">
            {(
              [
                ['normal', 'Normal'],
                ['smart', 'Inteligente'],
                ['auto_sell', 'Venda Auto'],
              ] as Array<[LootFilterMode, string]>
            ).map(([m, label]) => (
              <AdminBtn
                key={m}
                active={normalizeLootFilterMode(lootFilterMode) === m}
                onClick={() => onChangeLootFilter(m)}
              >
                {label}
              </AdminBtn>
            ))}
          </div>
        </div>
      </AdminSection>
    </div>
  );
}

interface EconomyTabProps {
  inRun: boolean;
  hud: RunHUDSnapshot | null;
  save: SaveData;
  onAddSandboxCrystals: (delta: number) => void;
  onRunAction: AdminActionRunner;
  getCtrl: () => import('../../game/phaser/PhaserBridge').DungeonController | null;
}

export function AdminEconomyTab({
  inRun,
  hud,
  save,
  onAddSandboxCrystals,
  onRunAction,
  getCtrl,
}: EconomyTabProps) {
  const [goldInput, setGoldInput] = useState(5000);
  const [crystalInput, setCrystalInput] = useState(1000);
  const [simFloor, setSimFloor] = useState(hud?.floor ?? 25);
  const [simLuck, setSimLuck] = useState(Math.round(hud?.computedStats.luck ?? 20));
  const [simRareLv, setSimRareLv] = useState(save.permanentUpgrades.rareLootChance);
  const [simSeed, setSimSeed] = useState(1);

  const simResult = useMemo(
    () => simulateDropProbabilities(simFloor, simLuck, simRareLv, 1000),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [simFloor, simLuck, simRareLv, simSeed]
  );

  return (
    <div className="space-y-3">
      <AdminSection
        title="Ouro da Partida"
        right={
          <span className="font-mono-num text-[11px] text-[#facc15]">
            Ouro atual: {(hud?.gold ?? 0).toLocaleString('pt-BR')}
          </span>
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {[-1000, 1000, 10000, 100000].map((amt) => (
            <AdminBtn
              key={amt}
              disabled={!inRun}
              tone={amt < 0 ? 'danger' : 'gold'}
              onClick={() =>
                onRunAction('economy', 'gold_delta', `Ouro ${amt >= 0 ? '+' : ''}${amt}`, () =>
                  getCtrl()?.adminAddGold?.(amt)
                )
              }
            >
              {amt >= 0 ? `+${amt.toLocaleString('pt-BR')}` : amt.toLocaleString('pt-BR')}
            </AdminBtn>
          ))}
        </div>
        <div className="flex items-end gap-1.5">
          <div className="w-40">
            <AdminNumberInput
              label="Valor Personalizado de Ouro"
              value={goldInput}
              step={500}
              onChange={setGoldInput}
            />
          </div>
          <AdminBtn
            disabled={!inRun}
            tone="gold"
            onClick={() =>
              onRunAction('economy', 'gold_custom', `Ouro +${goldInput}`, () =>
                getCtrl()?.adminAddGold?.(goldInput)
              )
            }
          >
            +Adicionar
          </AdminBtn>
          <AdminBtn
            disabled={!inRun}
            tone="danger"
            onClick={() =>
              onRunAction('economy', 'gold_remove', `Ouro -${goldInput}`, () =>
                getCtrl()?.adminAddGold?.(-Math.abs(goldInput))
              )
            }
          >
            −Remover
          </AdminBtn>
        </div>
      </AdminSection>

      <AdminSection
        title="Cristais (Sandbox Isolado — Nunca Altera Conta Legítima)"
        right={
          <span className="font-mono-num text-[11px] text-[#d8b4fe]">
            Sandbox: {save.crystals.toLocaleString('pt-BR')}
          </span>
        }
      >
        <p className="text-[10px] text-[#a79c8e]">
          Alterações de cristais ativam o Sandbox de Teste em memória e nunca são salvas no
          localStorage ou no Firestore da sua conta real.
        </p>
        <div className="flex flex-wrap items-end gap-1.5">
          <div className="w-36">
            <AdminNumberInput
              label="Cristais de Teste"
              value={crystalInput}
              step={250}
              onChange={setCrystalInput}
            />
          </div>
          <AdminBtn tone="arcane" onClick={() => onAddSandboxCrystals(Math.abs(crystalInput))}>
            +Cristais Teste
          </AdminBtn>
          <AdminBtn tone="danger" onClick={() => onAddSandboxCrystals(-Math.abs(crystalInput))}>
            −Cristais Teste
          </AdminBtn>
        </div>
      </AdminSection>

      <AdminSection
        title="Simulador de Probabilidades de Drop (1.000 Rolagens)"
        right={
          <AdminBtn tone="gold" onClick={() => setSimSeed((s) => s + 1)}>
            Rerrolar
          </AdminBtn>
        }
      >
        <div className="grid grid-cols-3 gap-2">
          <AdminNumberInput label="Andar" value={simFloor} min={1} max={300} onChange={setSimFloor} />
          <AdminNumberInput label="Sorte" value={simLuck} min={0} max={500} onChange={setSimLuck} />
          <AdminNumberInput
            label="Santuário Loot"
            value={simRareLv}
            min={0}
            max={20}
            onChange={setSimRareLv}
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <AdminMetricCell
            label="Drop Inimigo Normal"
            value={`${simResult.gearDropRates.normalEnemyPct}%`}
          />
          <AdminMetricCell
            label="Drop Elite"
            value={`${simResult.gearDropRates.elitePct}%`}
            accent="#fb923c"
          />
          <AdminMetricCell
            label="Drop Chefe"
            value={`${simResult.gearDropRates.bossPct}%`}
            accent="#facc15"
          />
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
          {RARITY_OPTIONS.map((r) => (
            <div key={r.value} className="bg-[#0b0812] border border-white/10 p-1.5 text-center">
              <div className="text-[10px] font-semibold" style={{ color: r.color }}>
                {r.label}
              </div>
              <div className="font-mono-num text-[11px] text-white mt-0.5">
                {simResult.theoreticalPct[r.value]}%
              </div>
              <div className="font-mono-num text-[9px] text-[#9a9083]">
                Sim: {simResult.simulatedCounts[r.value]}
              </div>
            </div>
          ))}
        </div>
      </AdminSection>
    </div>
  );
}

interface StoryTabProps {
  save: SaveData;
  onPlayCinematic: (id: CinematicDef['id']) => void;
  onTriggerChapterTransition: (chapterIndex: number, isFirstDiscovery: boolean) => void;
  onPlayBossDialogue: (bossId: string, stage: 'intro' | 'midPhase' | 'defeat') => void;
  onUnlockFragment: (fragmentId: string | 'all') => void;
  onSimulateNewPlayer: () => void;
  onResetSandboxNarrative: () => void;
}

export function AdminStoryTab({
  save,
  onPlayCinematic,
  onTriggerChapterTransition,
  onPlayBossDialogue,
  onUnlockFragment,
  onSimulateNewPlayer,
  onResetSandboxNarrative,
}: StoryTabProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [bossId, setBossId] = useState(BOSSES[0].id);
  const [bossStage, setBossStage] = useState<'intro' | 'midPhase' | 'defeat'>('intro');
  const [fragmentId, setFragmentId] = useState(MEMORY_FRAGMENTS[0].id);

  return (
    <div className="space-y-3">
      <AdminSection title="Cutscenes e Experiência Inicial">
        <div className="flex flex-wrap gap-1.5">
          <AdminBtn tone="gold" onClick={() => onPlayCinematic('intro')}>
            Reproduzir Intro (Prólogo)
          </AdminBtn>
          <AdminBtn tone="arcane" onClick={() => onPlayCinematic('floor100_ascension')}>
            Cutscene Andar 100
          </AdminBtn>
          <AdminBtn tone="emerald" onClick={onSimulateNewPlayer}>
            Simular Novo Jogador
          </AdminBtn>
          <AdminBtn tone="danger" onClick={onResetSandboxNarrative}>
            Resetar Narrativa (Sandbox)
          </AdminBtn>
        </div>
      </AdminSection>

      <AdminSection title="Transições de Capítulo e Descoberta de Bioma">
        <AdminSelect
          label="Capítulo / Bioma"
          value={String(chapterIdx)}
          onChange={(v) => setChapterIdx(Number(v))}
          options={CHAPTERS.map((c) => ({
            value: String(c.index),
            label: `${c.roman} · ${c.title} (${c.region})`,
          }))}
        />
        <div className="flex flex-wrap gap-1.5">
          <AdminBtn tone="gold" onClick={() => onTriggerChapterTransition(chapterIdx, true)}>
            Simular 1ª Descoberta de Bioma
          </AdminBtn>
          <AdminBtn onClick={() => onTriggerChapterTransition(chapterIdx, false)}>
            Reproduzir Transição Padrão
          </AdminBtn>
        </div>
      </AdminSection>

      <AdminSection title="Diálogos de Bosses">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <AdminSelect
            label="Boss"
            value={bossId}
            onChange={setBossId}
            options={BOSSES.map((b) => ({ value: b.id, label: b.name }))}
          />
          <AdminSelect
            label="Momento do Diálogo"
            value={bossStage}
            onChange={(v) => setBossStage(v as 'intro' | 'midPhase' | 'defeat')}
            options={[
              { value: 'intro', label: 'Introdução' },
              { value: 'midPhase', label: 'Meia-Vida / Fase 2' },
              { value: 'defeat', label: 'Derrota' },
            ]}
          />
        </div>
        <AdminBtn tone="arcane" onClick={() => onPlayBossDialogue(bossId, bossStage)}>
          Reproduzir Diálogo na Tela
        </AdminBtn>
      </AdminSection>

      <AdminSection
        title="Fragmentos de Memória (Sandbox)"
        right={
          <span className="font-mono-num text-[11px] text-[#f7de9c]">
            {save.narrative.collectedFragments.length}/{MEMORY_FRAGMENTS.length}
          </span>
        }
      >
        <AdminSelect
          label="Fragmento"
          value={fragmentId}
          onChange={setFragmentId}
          options={MEMORY_FRAGMENTS.map((f) => ({
            value: f.id,
            label: `#${f.order} · ${f.title}${save.narrative.collectedFragments.includes(f.id) ? ' ✓' : ''}`,
          }))}
        />
        <div className="flex flex-wrap gap-1.5">
          <AdminBtn tone="gold" onClick={() => onUnlockFragment(fragmentId)}>
            Desbloquear Selecionado
          </AdminBtn>
          <AdminBtn tone="arcane" onClick={() => onUnlockFragment('all')}>
            Desbloquear Todos ({MEMORY_FRAGMENTS.length})
          </AdminBtn>
        </div>
      </AdminSection>
    </div>
  );
}

interface DiagnosticsTabProps {
  diagnostics: AdminDiagnosticsSnapshot | null;
  overlays: AdminDebugOverlays;
  onUpdateOverlays: (partial: Partial<AdminDebugOverlays>) => void;
  auditEntries: AdminAuditClientEntry[];
  taintedRunCount: number;
  onRefreshAudit: () => void;
}

export function AdminDiagnosticsTab({
  diagnostics,
  overlays,
  onUpdateOverlays,
  auditEntries,
  taintedRunCount,
  onRefreshAudit,
}: DiagnosticsTabProps) {
  return (
    <div className="space-y-3">
      <AdminSection title="Overlays Visuais de Debug (Phaser)">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
          <AdminToggle
            label="Hitboxes (Herói/Inimigos/Projéteis)"
            checked={overlays.hitboxes}
            accent="emerald"
            onChange={(v) => onUpdateOverlays({ hitboxes: v })}
          />
          <AdminToggle
            label="Colisões (Paredes e Pilares)"
            checked={overlays.collisions}
            accent="gold"
            onChange={(v) => onUpdateOverlays({ collisions: v })}
          />
          <AdminToggle
            label="Alcance de Ataque e Habilidades"
            checked={overlays.ranges}
            accent="arcane"
            onChange={(v) => onUpdateOverlays({ ranges: v })}
          />
          <AdminToggle
            label="Áreas de Dano / Zonas AoE"
            checked={overlays.aoe}
            accent="danger"
            onChange={(v) => onUpdateOverlays({ aoe: v })}
          />
          <AdminToggle
            label="Pontos de Spawn e Portal"
            checked={overlays.spawns}
            accent="arcane"
            onChange={(v) => onUpdateOverlays({ spawns: v })}
          />
        </div>
      </AdminSection>

      <AdminSection
        title="Telemetria em Tempo Real"
        right={
          diagnostics ? (
            <span className="font-mono-num text-[10px] text-[#9a9083]">
              Run: {diagnostics.runId}
            </span>
          ) : null
        }
      >
        {!diagnostics ? (
          <div className="text-xs text-[#9a9083]">
            Inicie uma partida para visualizar telemetria em tempo real.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <AdminMetricCell
                label="FPS / Frame"
                value={`${diagnostics.fps} fps (${diagnostics.frameDeltaMs}ms)`}
                accent={diagnostics.fps >= 50 ? '#4ade80' : '#fb923c'}
              />
              <AdminMetricCell
                label="Carga do Mapa"
                value={`${diagnostics.floorLoadMs} ms`}
                accent="#38bdf8"
              />
              <AdminMetricCell
                label="DPS Atual / Pico"
                value={`${diagnostics.dpsCurrent.toLocaleString('pt-BR')} / ${diagnostics.dpsPeak.toLocaleString('pt-BR')}`}
                accent="#facc15"
              />
              <AdminMetricCell
                label="EXP/min · Nv/min"
                value={`${diagnostics.xpPerMin.toLocaleString('pt-BR')} · ${diagnostics.levelsPerMin}`}
                accent="#d8b4fe"
              />
              <AdminMetricCell
                label="Entidades Ativas"
                value={`${diagnostics.entities.total} (Inim: ${diagnostics.entities.enemies})`}
              />
              <AdminMetricCell
                label="Projéteis / Partíc."
                value={`${diagnostics.projectiles} / ${diagnostics.particles}`}
              />
              <AdminMetricCell
                label="Mult. EXP / Dano"
                value={`×${diagnostics.totalXpMultiplier.toFixed(2)} / ×${diagnostics.totalDamageMultiplier.toFixed(2)}`}
                accent="#f7de9c"
              />
              <AdminMetricCell
                label="Escala Inim. (HP/Dmg)"
                value={`×${diagnostics.enemyScaling.hpMult} / ×${diagnostics.enemyScaling.damageMult}`}
                accent="#fda4af"
              />
            </div>

            {diagnostics.runtimeErrors.length > 0 && (
              <div className="border border-[#f43f5e]/40 bg-[#1f0b12] p-2">
                <div className="text-[10px] font-bold uppercase text-[#fda4af] mb-1">
                  Erros Recentes ({diagnostics.runtimeErrors.length})
                </div>
                <div className="max-h-24 overflow-y-auto space-y-1 font-mono-num text-[10px] text-[#fecdd3]">
                  {diagnostics.runtimeErrors.map((err) => (
                    <div key={err.id}>
                      [{err.source}] {err.message}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </AdminSection>

      <AdminSection
        title={`Log de Auditoria do Servidor (${taintedRunCount} runs isoladas)`}
        right={
          <AdminBtn onClick={onRefreshAudit}>Atualizar</AdminBtn>
        }
      >
        {auditEntries.length === 0 ? (
          <div className="text-[11px] text-[#9a9083]">
            Nenhuma ação administrativa registrada ainda nesta sessão do servidor.
          </div>
        ) : (
          <div className="max-h-36 overflow-y-auto custom-scroll space-y-1 font-mono-num text-[10px]">
            {auditEntries.slice(0, 25).map((entry) => (
              <div
                key={entry.id}
                className="flex items-start justify-between gap-2 border-b border-white/5 pb-1 text-[#d5cbb9]"
              >
                <span className="truncate">
                  <strong className="text-[#f7de9c]">[{entry.category}]</strong> {entry.summary}
                </span>
                <span className="shrink-0 text-[#8c8274]">
                  {entry.timestampIso.slice(11, 19)}
                </span>
              </div>
            ))}
          </div>
        )}
      </AdminSection>
    </div>
  );
}
