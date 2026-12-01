import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Backpack,
  BookOpen,
  Coins,
  GripHorizontal,
  Map as MapIcon,
  Minus,
  ShieldAlert,
  Skull,
  Sparkles,
  Square,
  UserCog,
  X,
} from 'lucide-react';
import type { CinematicDef } from '../game/data/lore';
import { phaserBridge } from '../game/phaser/PhaserBridge';
import type {
  AdminAuditClientEntry,
  AdminDebugOverlays,
  AdminDiagnosticsSnapshot,
  AdminGameplayFlags,
  AdminStatOverrides,
} from '../game/systems/adminConfig';
import type { LootFilterMode, RunHUDSnapshot, SaveData } from '../game/types';
import {
  AdminCharacterTab,
  AdminDungeonTab,
  AdminEnemiesTab,
  AdminSkillsTab,
  type AdminActionRunner,
} from './admin/AdminCombatTabs';
import {
  AdminDiagnosticsTab,
  AdminEconomyTab,
  AdminEquipmentTab,
  AdminStoryTab,
} from './admin/AdminWorldAndDiagTabs';

type AdminTabId =
  | 'character'
  | 'skills'
  | 'dungeon'
  | 'enemies'
  | 'equipment'
  | 'economy'
  | 'story'
  | 'diagnostics';

const ADMIN_TABS: Array<{ id: AdminTabId; label: string; icon: typeof UserCog }> = [
  { id: 'character', label: 'Personagem', icon: UserCog },
  { id: 'skills', label: 'Habilidades', icon: Sparkles },
  { id: 'dungeon', label: 'Masmorra', icon: MapIcon },
  { id: 'enemies', label: 'Inimigos', icon: Skull },
  { id: 'equipment', label: 'Equipamentos', icon: Backpack },
  { id: 'economy', label: 'Economia', icon: Coins },
  { id: 'story', label: 'História', icon: BookOpen },
  { id: 'diagnostics', label: 'Diagnóstico', icon: Activity },
];

export interface AdminPanelProps {
  inRun: boolean;
  isTestModeActive: boolean;
  isSandboxSaveActive: boolean;
  hud: RunHUDSnapshot | null;
  save: SaveData;
  flags: AdminGameplayFlags;
  overrides: AdminStatOverrides;
  overlays: AdminDebugOverlays;
  auditEntries: AdminAuditClientEntry[];
  taintedRunCount: number;
  onClose: () => void;
  onExitSandboxSave: () => void;
  onUpdateFlags: (partial: Partial<AdminGameplayFlags>, summary: string) => void;
  onUpdateOverrides: (partial: Partial<AdminStatOverrides>, summary: string) => void;
  onResetOverrides: () => void;
  onUpdateOverlays: (partial: Partial<AdminDebugOverlays>) => void;
  onToggleUnlockAllClasses: (next: boolean) => void;
  onChangeLootFilter: (mode: LootFilterMode) => void;
  onAddSandboxCrystals: (delta: number) => void;
  onPlayCinematic: (id: CinematicDef['id']) => void;
  onTriggerChapterTransition: (chapterIndex: number, isFirstDiscovery: boolean) => void;
  onPlayBossDialogue: (bossId: string, stage: 'intro' | 'midPhase' | 'defeat') => void;
  onUnlockFragment: (fragmentId: string | 'all') => void;
  onSimulateNewPlayer: () => void;
  onResetSandboxNarrative: () => void;
  onRefreshAudit: () => void;
  onRunAction: AdminActionRunner;
}

export function AdminPanel({
  inRun,
  isTestModeActive,
  isSandboxSaveActive,
  hud,
  save,
  flags,
  overrides,
  overlays,
  auditEntries,
  taintedRunCount,
  onClose,
  onExitSandboxSave,
  onUpdateFlags,
  onUpdateOverrides,
  onResetOverrides,
  onUpdateOverlays,
  onToggleUnlockAllClasses,
  onChangeLootFilter,
  onAddSandboxCrystals,
  onPlayCinematic,
  onTriggerChapterTransition,
  onPlayBossDialogue,
  onUnlockFragment,
  onSimulateNewPlayer,
  onResetSandboxNarrative,
  onRefreshAudit,
  onRunAction,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTabId>('character');
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState(() => ({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 650) : 40,
    y: 56,
  }));
  const [diagnostics, setDiagnostics] = useState<AdminDiagnosticsSnapshot | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  // Poll real-time diagnostics at 4Hz when Diagnostics tab is visible
  useEffect(() => {
    if (minimized || activeTab !== 'diagnostics') return;
    const poll = () => {
      const snap = phaserBridge.getController()?.adminGetDiagnostics?.() ?? null;
      setDiagnostics(snap);
    };
    poll();
    onRefreshAudit();
    const id = window.setInterval(poll, 250);
    return () => window.clearInterval(id);
  }, [activeTab, minimized, onRefreshAudit]);

  // Smooth pointer drag on header bar
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const maxX = Math.max(16, window.innerWidth - 260);
      const maxY = Math.max(16, window.innerHeight - 60);
      setPos({
        x: Math.max(8, Math.min(maxX, dragRef.current.origX + dx)),
        y: Math.max(8, Math.min(maxY, dragRef.current.origY + dy)),
      });
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const getCtrl = () => phaserBridge.getController();

  return (
    <aside
      data-hud-surface="true"
      data-testid="owner-admin-panel"
      aria-label="Painel Administrativo Dungeon Ascension"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
      }}
      className={`fixed z-[75] pointer-events-auto select-none border border-[#c99a45]/60 bg-[#0d0a14] shadow-[0_20px_60px_rgba(0,0,0,0.88)] flex flex-col ${
        minimized ? 'w-[310px]' : 'w-[min(95vw,620px)] max-h-[82vh]'
      }`}
    >
      {/* Draggable Header Bar */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        className="flex items-center justify-between gap-2 px-3 py-2 bg-[#161024] border-b border-[#c99a45]/40 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-4 h-4 text-[#c99a45] shrink-0" />
          <ShieldAlert className="w-4 h-4 text-[#f43f5e] shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-xs font-bold tracking-[0.14em] text-[#f7de9c] uppercase truncate">
              Console Admin · Proprietário
            </div>
            <div className="text-[10px] font-mono-num text-[#fda4af] truncate">
              {isTestModeActive || isSandboxSaveActive
                ? 'PARTIDA DE TESTE · RANKING E SAVE REAL ISOLADOS'
                : 'PRONTO (F8) · QUALQUER AÇÃO ATIVA MODO TESTE'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isSandboxSaveActive && !inRun && (
            <button
              type="button"
              onClick={onExitSandboxSave}
              title="Restaurar conta legítima e sair do Sandbox de Teste"
              className="px-2 py-1 text-[10px] font-mono-num uppercase bg-[#2a1019] hover:bg-[#3f1625] border border-[#f43f5e]/60 text-[#fda4af] cursor-pointer"
            >
              Sair Sandbox
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? 'Expandir painel admin' : 'Minimizar painel admin'}
            className="w-7 h-7 flex items-center justify-center bg-[#1c152c] hover:bg-[#2a2042] border border-[#c99a45]/35 text-[#f7de9c] cursor-pointer"
          >
            {minimized ? <Square className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel admin (F8)"
            className="w-7 h-7 flex items-center justify-center bg-[#2b1018] hover:bg-[#441624] border border-[#f43f5e]/45 text-[#fda4af] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* 8 Organized Tabs */}
          <nav
            aria-label="Seções administrativas"
            className="grid grid-cols-4 sm:grid-cols-8 border-b border-[#c99a45]/25 bg-[#110d1b]"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`admin-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-1.5 py-2 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-[#f7de9c] bg-[#211638] text-[#f7de9c]'
                      : 'border-transparent text-[#9d9385] hover:text-[#ece4d6] hover:bg-[#191326]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-full">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Tab Body */}
          <div className="flex-1 overflow-y-auto custom-scroll p-3">
            {activeTab === 'character' && (
              <AdminCharacterTab
                inRun={inRun}
                hud={hud}
                flags={flags}
                overrides={overrides}
                onUpdateFlags={onUpdateFlags}
                onUpdateOverrides={onUpdateOverrides}
                onResetOverrides={onResetOverrides}
                onRunAction={onRunAction}
                getCtrl={getCtrl}
              />
            )}
            {activeTab === 'skills' && (
              <AdminSkillsTab
                inRun={inRun}
                hud={hud}
                unlockAllClassesTemp={flags.unlockAllClassesTemp}
                onToggleUnlockAllClasses={onToggleUnlockAllClasses}
                onRunAction={onRunAction}
                getCtrl={getCtrl}
              />
            )}
            {activeTab === 'dungeon' && (
              <AdminDungeonTab
                inRun={inRun}
                hud={hud}
                flags={flags}
                onUpdateFlags={onUpdateFlags}
                onRunAction={onRunAction}
                getCtrl={getCtrl}
              />
            )}
            {activeTab === 'enemies' && (
              <AdminEnemiesTab
                inRun={inRun}
                hud={hud}
                flags={flags}
                onUpdateFlags={onUpdateFlags}
                onRunAction={onRunAction}
                getCtrl={getCtrl}
              />
            )}
            {activeTab === 'equipment' && (
              <AdminEquipmentTab
                inRun={inRun}
                hud={hud}
                lootFilterMode={save.settings.lootFilterMode ?? 'normal'}
                onChangeLootFilter={onChangeLootFilter}
                onRunAction={onRunAction}
                getCtrl={getCtrl}
              />
            )}
            {activeTab === 'economy' && (
              <AdminEconomyTab
                inRun={inRun}
                hud={hud}
                save={save}
                onAddSandboxCrystals={onAddSandboxCrystals}
                onRunAction={onRunAction}
                getCtrl={getCtrl}
              />
            )}
            {activeTab === 'story' && (
              <AdminStoryTab
                save={save}
                onPlayCinematic={onPlayCinematic}
                onTriggerChapterTransition={onTriggerChapterTransition}
                onPlayBossDialogue={onPlayBossDialogue}
                onUnlockFragment={onUnlockFragment}
                onSimulateNewPlayer={onSimulateNewPlayer}
                onResetSandboxNarrative={onResetSandboxNarrative}
              />
            )}
            {activeTab === 'diagnostics' && (
              <AdminDiagnosticsTab
                diagnostics={diagnostics}
                overlays={overlays}
                onUpdateOverlays={onUpdateOverlays}
                auditEntries={auditEntries}
                taintedRunCount={taintedRunCount}
                onRefreshAudit={onRefreshAudit}
              />
            )}
          </div>
        </>
      )}
    </aside>
  );
}
