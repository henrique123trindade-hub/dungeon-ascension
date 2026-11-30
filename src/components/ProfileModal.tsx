import { useEffect, useState } from 'react';
import { ACHIEVEMENTS } from '../game/data/achievements';
import { CLASSES, getVisibleClasses } from '../game/data/classes';
import {
  computeFavoriteClass,
  formatPlayTime,
  getTitleLabel,
  getUnlockedTitles,
  PLAYER_AVATARS,
  PLAYER_TITLES,
  validateUsername,
} from '../game/systems/accountLogic';
import {
  checkUsernameAvailable,
  sendPasswordRecoveryEmail,
  translateAuthError,
} from '../game/systems/cloudSaveService';
import type {
  AvatarId,
  ClassId,
  PlayerAccountMeta,
  PlayerProfileData,
  SaveData,
} from '../game/types';
import {
  AttributesIcon,
  CheckIcon,
  ClassIcon,
  CloudSyncIcon,
  KeySigilIcon,
  LockIcon,
  LogoutIcon,
  PlayIcon,
  ProfileIcon,
  SettingsIcon,
  ShieldCrestIcon,
  SpinnerSigilIcon,
  WarningIcon,
} from './Icons';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';
import {
  RpgButton,
  RpgModalShell,
  RpgPanel,
  RpgSectionLabel,
  RpgStatPlate,
  RpgTabBar,
  type RpgTabItem,
} from './ui/RpgPrimitives';

interface ProfileModalProps {
  save: SaveData;
  profile: PlayerProfileData | null;
  account: PlayerAccountMeta | null;
  onUpdateProfile: (patch: {
    username: string;
    avatarId: AvatarId;
    equippedTitle: string;
    favoriteClass: ClassId;
    publicProfile: boolean;
  }) => Promise<void>;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

type ProfileTab = 'overview' | 'customize' | 'account';

function formatCreationDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

export function ProfileModal({
  save,
  profile,
  account,
  onUpdateProfile,
  onOpenAuth,
  onSignOut,
  onClose,
}: ProfileModalProps) {
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [editUsername, setEditUsername] = useState(profile?.username ?? '');
  const [editAvatar, setEditAvatar] = useState<AvatarId>(profile?.avatarId ?? 'crest_emblem');
  const [editTitle, setEditTitle] = useState(profile?.equippedTitle ?? 'novato_masmorra');
  const [editFavClass, setEditFavClass] = useState<ClassId>(
    profile?.favoriteClass ?? computeFavoriteClass(save)
  );
  const [editPublic, setEditPublic] = useState<boolean>(profile?.publicProfile ?? true);

  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  >('idle');
  const [usernameHint, setUsernameHint] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!profile) return;
    setEditUsername(profile.username);
    setEditAvatar(profile.avatarId);
    setEditTitle(profile.equippedTitle);
    setEditFavClass(profile.favoriteClass);
    setEditPublic(profile.publicProfile);
  }, [profile]);

  useEffect(() => {
    if (!profile || tab !== 'customize') return;
    const trimmed = editUsername.trim();
    if (trimmed.toLowerCase() === profile.usernameLower) {
      setUsernameStatus('idle');
      setUsernameHint('');
      return;
    }
    const validation = validateUsername(trimmed);
    if (!validation.valid) {
      setUsernameStatus('invalid');
      setUsernameHint(validation.error || 'Nome de usuário inválido.');
      return;
    }

    let cancelled = false;
    setUsernameStatus('checking');
    setUsernameHint('Verificando disponibilidade...');
    const timer = window.setTimeout(async () => {
      try {
        const available = await checkUsernameAvailable(validation.username, profile.uid);
        if (cancelled) return;
        if (available) {
          setUsernameStatus('available');
          setUsernameHint('Nome de usuário disponível.');
        } else {
          setUsernameStatus('taken');
          setUsernameHint('Este nome de usuário já está em uso.');
        }
      } catch {
        if (!cancelled) {
          setUsernameStatus('idle');
          setUsernameHint('');
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [editUsername, profile, tab]);

  const favoriteClassId = profile?.favoriteClass ?? computeFavoriteClass(save);
  const favoriteClass = CLASSES[favoriteClassId] ?? CLASSES.warrior;
  const unlockedTitles = getUnlockedTitles(save);
  const unlockedTitleIds = new Set(unlockedTitles.map((t) => t.id));
  const visibleClasses = getVisibleClasses(save.unlockedSecretClasses);
  const availableAvatars = PLAYER_AVATARS.filter(
    (a) => !a.secretClassId || save.unlockedSecretClasses.includes(a.secretClassId)
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setFeedback(null);

    const parsed = validateUsername(editUsername);
    if (!parsed.valid) {
      setFeedback({ kind: 'error', text: parsed.error || 'Nome de usuário inválido.' });
      return;
    }
    if (usernameStatus === 'taken') {
      setFeedback({ kind: 'error', text: 'Este nome de usuário já está em uso.' });
      return;
    }

    setSaving(true);
    try {
      await onUpdateProfile({
        username: parsed.username,
        avatarId: editAvatar,
        equippedTitle: unlockedTitleIds.has(editTitle) ? editTitle : 'novato_masmorra',
        favoriteClass: editFavClass,
        publicProfile: editPublic,
      });
      setFeedback({ kind: 'success', text: 'Perfil atualizado e salvo na nuvem.' });
    } catch (err) {
      setFeedback({ kind: 'error', text: translateAuthError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!account?.email) return;
    setFeedback(null);
    setSaving(true);
    try {
      await sendPasswordRecoveryEmail(account.email);
      setFeedback({
        kind: 'success',
        text: `Enviamos um e-mail de redefinição de senha para ${account.email}.`,
      });
    } catch (err) {
      setFeedback({ kind: 'error', text: translateAuthError(err) });
    } finally {
      setSaving(false);
    }
  };

  const profileTabs: Array<RpgTabItem<ProfileTab>> = [
    {
      id: 'overview',
      label: 'Visão Geral',
      icon: <ProfileIcon className="w-4 h-4" />,
      testId: 'profile-tab-overview',
    },
    {
      id: 'customize',
      label: 'Personalizar',
      icon: <AttributesIcon className="w-4 h-4" />,
      testId: 'profile-tab-customize',
    },
    {
      id: 'account',
      label: 'Conta',
      icon: <SettingsIcon className="w-4 h-4" />,
      testId: 'profile-tab-account',
    },
  ];

  const subtitleText = profile
    ? `${getTitleLabel(profile.equippedTitle)} · Desde ${formatCreationDate(profile.createdAtIso)}`
    : 'Progresso Local · Visitante';

  return (
    <RpgModalShell
      title={profile ? profile.username : 'Modo Visitante'}
      subtitle={subtitleText}
      icon={<PlayerAvatarBadge avatarId={profile?.avatarId ?? 'crest_emblem'} size="sm" />}
      ariaLabel="Perfil do Jogador"
      testId="profile-modal"
      maxWidthClass="max-w-2xl"
      heightClass="max-h-[90vh]"
      onClose={onClose}
    >
      {/* Authenticated Tabs */}
      {profile && (
        <RpgTabBar
          tabs={profileTabs}
          activeTab={tab}
          onSelect={(next) => {
            setTab(next);
            setFeedback(null);
          }}
          ariaLabel="Seções do Perfil"
        />
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-5 sm:p-6 space-y-5">
        {feedback && (
          <RpgPanel
            bezel={feedback.kind === 'success' ? 'gold' : 'crimson'}
            chamfer="xs"
            innerClassName={`flex items-start gap-2.5 px-3.5 py-2.5 text-xs leading-relaxed ${
              feedback.kind === 'success' ? 'text-[#dcfce7]' : 'text-[#fecaca]'
            }`}
          >
            <div role="status" className="flex items-start gap-2.5 w-full">
              {feedback.kind === 'success' ? (
                <CheckIcon className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
              ) : (
                <WarningIcon className="w-4 h-4 text-[#f87171] shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          </RpgPanel>
        )}

        {/* GUEST BANNER */}
        {!profile && (
          <RpgPanel
            bezel="arcane"
            chamfer="sm"
            innerClassName="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-[#f7de9c]">
                <CloudSyncIcon className="w-4 h-4 text-[#d8b4fe]" />
                <span>Salve seu progresso na nuvem</span>
              </div>
              <p className="text-xs text-[#c7bdb0] leading-relaxed">
                Você está jogando como visitante. Crie uma conta ou entre com o Google para
                personalizar seu nome, brasão, título e acessar seu progresso em qualquer
                dispositivo.
              </p>
            </div>
            <div className="shrink-0">
              <RpgButton
                variant="primary"
                size="md"
                data-testid="profile-guest-login"
                icon={<PlayIcon className="w-3.5 h-3.5" />}
                onClick={() => onOpenAuth('login')}
              >
                Entrar / Criar Conta
              </RpgButton>
            </div>
          </RpgPanel>
        )}

        {/* OVERVIEW TAB (also shown to guests) */}
        {(!profile || tab === 'overview') && (
          <div className="space-y-5">
            {/* Career Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <RpgStatPlate label="Melhor Andar" value={save.bestFloor > 0 ? `${save.bestFloor}` : '—'} />
              <RpgStatPlate label="Inimigos Derrotados" value={save.totalKills.toLocaleString('pt-BR')} />
              <RpgStatPlate
                label="Chefes Derrotados"
                value={save.totalBossKills.toLocaleString('pt-BR')}
                accentColor="#d8b4fe"
              />
              <RpgStatPlate label="Partidas Jogadas" value={save.totalRuns.toLocaleString('pt-BR')} />
              <RpgStatPlate label="Tempo de Jogo" value={formatPlayTime(save.totalPlayTimeSec)} />
              <RpgStatPlate
                label="Conquistas"
                value={`${save.unlockedAchievements.length} / ${ACHIEVEMENTS.length}`}
              />
              <RpgStatPlate label="Ascensão" value={`${save.ascensionLevel}`} accentColor="#c084fc" />
              <RpgStatPlate
                label="Classe Favorita"
                value={
                  <span className="inline-flex items-center gap-1.5 text-sm font-sans font-semibold text-[#f7de9c]">
                    <span style={{ color: favoriteClass.accentColor }}>
                      <ClassIcon classId={favoriteClass.id} className="w-4 h-4" />
                    </span>
                    <span className="truncate">{favoriteClass.name}</span>
                  </span>
                }
              />
            </div>

            {/* Competitive Career Highlights */}
            <div className="grid grid-cols-3 gap-2.5">
              <RpgStatPlate
                label="Combo Supremo"
                value={
                  (save.competitive?.highestCombo ?? 0) > 0
                    ? `${(save.competitive?.highestCombo ?? 0).toLocaleString('pt-BR')} golpes`
                    : '—'
                }
                accentColor="#facc15"
              />
              <RpgStatPlate
                label="Maior Dano Único"
                value={
                  (save.competitive?.highestSingleHit ?? 0) > 0
                    ? (save.competitive?.highestSingleHit ?? 0).toLocaleString('pt-BR')
                    : '—'
                }
                accentColor="#fca5a5"
              />
              <RpgStatPlate
                label="Fortuna Legítima"
                value={`${(save.competitive?.totalGoldEarned ?? 0).toLocaleString('pt-BR')}g`}
                accentColor="#fde68a"
              />
            </div>

            {/* Unlocked Secret Classes */}
            {save.unlockedSecretClasses.length > 0 && (
              <div className="pt-3 border-t border-[#c99a45]/20">
                <RpgSectionLabel accent="arcane" className="mb-2.5">
                  Classes Secretas Desbloqueadas
                </RpgSectionLabel>
                <div className="flex flex-wrap gap-2">
                  {save.unlockedSecretClasses.map((clsId) => {
                    const cls = CLASSES[clsId];
                    if (!cls) return null;
                    return (
                      <RpgPanel
                        key={clsId}
                        bezel="gold"
                        chamfer="xs"
                        innerClassName="px-3 py-1.5 flex items-center gap-2 text-xs text-[#f7e7c1]"
                      >
                        <span style={{ color: cls.accentColor }}>
                          <ClassIcon classId={cls.id} className="w-4 h-4" />
                        </span>
                        <span className="font-display font-bold tracking-wide">{cls.name}</span>
                      </RpgPanel>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Best Runs Summary */}
            <div className="pt-3 border-t border-[#c99a45]/20">
              <RpgSectionLabel className="mb-2.5">Melhores Expedições</RpgSectionLabel>
              {save.records.length === 0 ? (
                <RpgPanel bezel="iron" chamfer="xs" innerClassName="p-4">
                  <p className="text-xs text-[#9a9083]">
                    Nenhuma expedição concluída ainda. Entre na masmorra para registrar seus recordes.
                  </p>
                </RpgPanel>
              ) : (
                <div className="space-y-2">
                  {save.records.slice(0, 4).map((rec) => {
                    const cls = CLASSES[rec.classId] ?? CLASSES.warrior;
                    return (
                      <RpgPanel
                        key={rec.id}
                        bezel="iron"
                        chamfer="xs"
                        innerClassName="flex items-center justify-between px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span style={{ color: cls.accentColor }}>
                            <ClassIcon classId={cls.id} className="w-4 h-4" />
                          </span>
                          <span className="font-semibold text-[#f7e7c1] truncate">{cls.name}</span>
                          <span className="text-[#7d756b]" aria-hidden="true">·</span>
                          <span className="font-mono-num text-[#f7de9c]">Andar {rec.floor}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono-num text-[#a79c8e] shrink-0">
                          <span>Nv. {rec.level}</span>
                          <span>{rec.kills} abates</span>
                          <span>{formatPlayTime(rec.durationSec)}</span>
                        </div>
                      </RpgPanel>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CUSTOMIZE TAB */}
        {profile && tab === 'customize' && (
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div>
              <label
                htmlFor="profile-edit-username"
                className="block text-xs font-display uppercase tracking-[0.14em] text-[#d7ccb8] mb-1.5"
              >
                Nome de usuário
              </label>
              <input
                id="profile-edit-username"
                data-testid="profile-username-input"
                type="text"
                maxLength={20}
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="rpg-input w-full px-3.5 py-2.5 text-sm"
              />
              {usernameHint && (
                <p
                  className={`mt-1 text-[11px] ${
                    usernameStatus === 'available'
                      ? 'text-[#4ade80]'
                      : usernameStatus === 'taken' || usernameStatus === 'invalid'
                        ? 'text-[#f87171]'
                        : 'text-[#a79c8e]'
                  }`}
                >
                  {usernameHint}
                </p>
              )}
            </div>

            <div>
              <RpgSectionLabel className="mb-2.5">Brasão / Avatar</RpgSectionLabel>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {availableAvatars.map((opt) => {
                  const active = editAvatar === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditAvatar(opt.id)}
                      className={`rpg-chamfer-xs p-[1.5px] transition-all cursor-pointer ${
                        active
                          ? 'rpg-bezel-gold rpg-arcane-shadow'
                          : 'rpg-bezel-iron hover:opacity-95'
                      }`}
                    >
                      <span
                        className={`rpg-chamfer-xs p-2 flex flex-col items-center gap-1.5 w-full h-full ${
                          active
                            ? 'bg-gradient-to-b from-[#3b156b] to-[#1a0d2e] text-[#f7de9c]'
                            : 'bg-[#120e1a] text-[#a79c8e] hover:text-[#f3e4c2]'
                        }`}
                      >
                        <PlayerAvatarBadge avatarId={opt.id} size="sm" />
                        <span className="text-[11px] truncate w-full text-center font-medium">
                          {opt.label}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <RpgSectionLabel className="mb-2.5">
                Título Equipado ({unlockedTitles.length} / {PLAYER_TITLES.length} desbloqueados)
              </RpgSectionLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PLAYER_TITLES.map((title) => {
                  const unlocked = unlockedTitleIds.has(title.id);
                  const selected = editTitle === title.id;
                  return (
                    <button
                      key={title.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && setEditTitle(title.id)}
                      className={`rpg-chamfer-xs p-[1.5px] text-left transition-all ${
                        !unlocked
                          ? 'rpg-bezel-disabled cursor-not-allowed opacity-60'
                          : selected
                            ? 'rpg-bezel-gold cursor-pointer'
                            : 'rpg-bezel-iron hover:brightness-110 cursor-pointer'
                      }`}
                    >
                      <span
                        className={`rpg-chamfer-xs block p-2.5 w-full h-full ${
                          !unlocked
                            ? 'bg-[#0e0c14] text-[#6d655b]'
                            : selected
                              ? 'bg-gradient-to-b from-[#3b156b] to-[#1a0d2e] text-[#f7de9c]'
                              : 'bg-[#120e1a] text-[#e5dccb]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-xs font-display font-bold tracking-wide"
                            style={
                              unlocked && title.accentColor ? { color: title.accentColor } : undefined
                            }
                          >
                            {title.label}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {title.competitive && (
                              <span className="text-[9px] font-display uppercase tracking-wider text-[#d4a64a]">
                                Hall
                              </span>
                            )}
                            {!unlocked && <LockIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />}
                          </div>
                        </div>
                        <div className="text-[11px] text-[#9a9083] mt-0.5">{title.requirement}</div>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-fav-class"
                  className="block text-xs font-display uppercase tracking-[0.14em] text-[#d7ccb8] mb-1.5"
                >
                  Classe Favorita em Destaque
                </label>
                <select
                  id="profile-fav-class"
                  value={editFavClass}
                  onChange={(e) => setEditFavClass(e.target.value as ClassId)}
                  className="rpg-input w-full px-3 py-2.5 text-sm"
                >
                  {visibleClasses.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#120f1a]">
                      {c.name} — {c.archetype}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <RpgPanel
                  bezel="iron"
                  chamfer="xs"
                  innerClassName="flex items-center justify-between px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-xs font-medium text-[#e6dfd2]">Perfil Público</div>
                    <div className="text-[11px] text-[#9a9083]">
                      Visível no Hall dos Ascendentes
                    </div>
                  </div>
                  <RpgButton
                    variant={editPublic ? 'arcane' : 'ghost'}
                    size="sm"
                    active={editPublic}
                    role="switch"
                    aria-checked={editPublic}
                    onClick={() => setEditPublic((prev) => !prev)}
                  >
                    {editPublic ? 'SIM' : 'NÃO'}
                  </RpgButton>
                </RpgPanel>
              </div>
            </div>

            <RpgButton
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              data-testid="profile-save-btn"
              disabled={saving || usernameStatus === 'checking' || usernameStatus === 'taken'}
              icon={saving ? <SpinnerSigilIcon className="w-4 h-4 animate-spin" /> : undefined}
            >
              Salvar Alterações
            </RpgButton>
          </form>
        )}

        {/* ACCOUNT & SECURITY TAB */}
        {profile && account && tab === 'account' && (
          <div className="space-y-4">
            <RpgPanel bezel="subtle" chamfer="sm" innerClassName="p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#a79c8e]">E-mail da conta</span>
                <span className="text-[#f7e7c1] font-mono-num truncate">{account.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#a79c8e]">Verificação</span>
                <span className="inline-flex items-center gap-1.5 text-[#4ade80] font-medium">
                  <ShieldCrestIcon className="w-3.5 h-3.5" />
                  <span>E-mail verificado</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#a79c8e]">Método de acesso</span>
                <span className="text-[#f7de9c] font-medium">
                  {account.authProvider === 'google'
                    ? 'Conta Google (OAuth)'
                    : 'E-mail e senha própria'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#a79c8e]">Conta criada em</span>
                <span className="text-[#e8dfd0]">{formatCreationDate(account.createdAtIso)}</span>
              </div>
            </RpgPanel>

            {account.authProvider === 'password' ? (
              <RpgButton
                variant="secondary"
                size="md"
                fullWidth
                disabled={saving}
                icon={<KeySigilIcon className="w-4 h-4" />}
                onClick={() => void handleSendPasswordReset()}
              >
                Enviar e-mail para alterar senha
              </RpgButton>
            ) : (
              <RpgPanel bezel="iron" chamfer="xs" innerClassName="p-3.5">
                <p className="text-xs text-[#b4a99a] leading-relaxed">
                  Sua autenticação é gerenciada com segurança diretamente pelo Google. O jogo nunca
                  solicita nem armazena a senha da sua conta Google.
                </p>
              </RpgPanel>
            )}

            <div className="pt-3 border-t border-[#c99a45]/20">
              <RpgButton
                variant="danger"
                size="md"
                fullWidth
                data-testid="profile-signout-btn"
                icon={<LogoutIcon className="w-4 h-4" />}
                onClick={() => void onSignOut()}
              >
                Encerrar Sessão
              </RpgButton>
            </div>
          </div>
        )}
      </div>
    </RpgModalShell>
  );
}

export function AccountMenuTrigger({
  profile,
  loading,
  onOpenProfile,
  onOpenAuth,
}: {
  profile: PlayerProfileData | null;
  loading: boolean;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
}) {
  if (loading) {
    return (
      <span className="rpg-bezel-iron rpg-chamfer-xs p-[1px] inline-flex">
        <span className="rpg-chamfer-xs bg-[#120e1a] px-3 py-1.5 text-xs text-[#a79c8e] inline-flex items-center gap-1.5">
          <SpinnerSigilIcon className="w-3.5 h-3.5 animate-spin text-[#d4a64a]" />
          <span className="font-display uppercase tracking-wider text-[11px]">Conta</span>
        </span>
      </span>
    );
  }

  if (profile) {
    return (
      <button
        type="button"
        data-testid="topbar-account-btn"
        data-variant="secondary"
        onClick={onOpenProfile}
        aria-label={`Perfil de ${profile.username}`}
        className="rpg-btn-shell rpg-chamfer-xs cursor-pointer"
      >
        <span className="rpg-btn-inner rpg-chamfer-xs px-2.5 py-1 gap-2 text-xs text-[#f7de9c] whitespace-nowrap">
          <PlayerAvatarBadge avatarId={profile.avatarId} size="sm" className="w-6 h-6" />
          <span className="max-w-[128px] truncate font-display font-bold tracking-wide">
            {profile.username}
          </span>
        </span>
      </button>
    );
  }

  return (
    <RpgButton
      variant="secondary"
      size="sm"
      data-testid="topbar-login-btn"
      icon={<ProfileIcon className="w-4 h-4" />}
      onClick={onOpenAuth}
    >
      Entrar
    </RpgButton>
  );
}
