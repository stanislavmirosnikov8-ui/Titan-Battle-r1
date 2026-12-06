import React, { useEffect, useState } from 'react';
import { CHARACTER_LIST, CHARACTERS, ENEMIES, ENEMY_LIST } from '../data/roster';
import {
  COOP_MAX_PLAYERS,
  CharacterId,
  CoopRoomSummary,
  EnemyId,
  getCoopBossMultiplier,
} from '../types/game';
import { UserProfile } from '../utils/userProfile';
import { PreviewCanvas } from './SelectionModal';

interface CoopModalProps {
  isOpen: boolean;
  room: CoopRoomSummary | null;
  myId: string;
  errorMsg: string;
  noticeMsg?: string | null;
  loading: boolean;
  userProfile: UserProfile;
  selectedChar: CharacterId;
  selectedEnemy: EnemyId;
  oldGt4Model?: boolean;
  unlockedChars: Record<string, boolean>;
  onClearError: () => void;
  onClearNotice?: () => void;
  onClose: () => void;
  onCreateRoom: (opts: {
    character: CharacterId;
    bossId: EnemyId;
    password?: string;
  }) => void;
  onJoinRoom: (opts: {
    code: string;
    character: CharacterId;
    password?: string;
  }) => void;
  onSelectChar: (charId: CharacterId) => void;
  onSelectBoss: (bossId: EnemyId) => void;
  onKickPlayer: (targetId: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
}

function formatMultiplier(mult: number): string {
  return Number.isInteger(mult) ? `×${mult}.0` : `×${mult.toFixed(1)}`;
}

export const CoopModal: React.FC<CoopModalProps> = ({
  isOpen,
  room,
  myId,
  errorMsg,
  noticeMsg,
  loading,
  userProfile,
  selectedChar,
  selectedEnemy,
  oldGt4Model = false,
  unlockedChars,
  onClearError,
  onClearNotice,
  onClose,
  onCreateRoom,
  onJoinRoom,
  onSelectChar,
  onSelectBoss,
  onKickPlayer,
  onStartMatch,
  onLeaveRoom,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [joinCode, setJoinCode] = useState('');
  const [password, setPassword] = useState('');
  const [hasPassword, setHasPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState('');

  const availableChars = [
    ...CHARACTER_LIST,
    ...(unlockedChars['injured_titan'] ? [CHARACTERS.injured_titan] : []),
    ...(unlockedChars['injured_tvman'] ? [CHARACTERS.injured_tvman] : []),
    ...(unlockedChars['injured_speakerman'] ? [CHARACTERS.injured_speakerman] : []),
  ];
  const ownedChars = availableChars.filter((c) => Boolean(unlockedChars[c.id]));
  const safeSelectedChar: CharacterId = unlockedChars[selectedChar]
    ? selectedChar
    : (ownedChars[0]?.id ?? 'videotaper');

  useEffect(() => {
    if (!isOpen) return;
    if (!unlockedChars[selectedChar]) {
      onSelectChar(safeSelectedChar);
    }
  }, [isOpen, selectedChar, unlockedChars, safeSelectedChar, onSelectChar]);

  if (!isOpen) return null;

  const isHost = Boolean(
    room && room.players.some((p) => p.id === myId && p.isHost)
  );
  const activeBossId: EnemyId = room ? room.bossId : selectedEnemy;
  const activeBoss = ENEMIES[activeBossId] ?? ENEMIES.gman4;
  const playerCount = room ? Math.max(1, room.players.length) : 1;
  const bossMult = getCoopBossMultiplier(playerCount);
  const bonusPct = Math.round((bossMult - 1) * 100);
  const scaledBossHp = Math.round(activeBoss.maxHp * bossMult);
  const maxPlayers = room?.maxPlayers ?? COOP_MAX_PLAYERS;
  const emptySlots = room ? Math.max(0, maxPlayers - room.players.length) : 0;

  const displayedError = localError || errorMsg;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    onClearError();
    onCreateRoom({
      character: safeSelectedChar,
      bossId: selectedEnemy,
      password: hasPassword ? password.trim() : undefined,
    });
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (!cleaned) {
      setLocalError('Введите код лобби');
      return;
    }
    if (cleaned.length !== 5) {
      setLocalError('Код лобби должен содержать 5 символов');
      return;
    }
    setLocalError('');
    onClearError();
    onJoinRoom({
      code: cleaned,
      character: safeSelectedChar,
      password: password.trim() || undefined,
    });
  };

  const handleCopyCode = () => {
    if (!room?.code) return;
    const code = room.code;
    const markCopied = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.className = 'fixed opacity-0 pointer-events-none';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        markCopied();
      } catch {
        setLocalError(`Не удалось скопировать. Код: ${code}`);
      }
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(code).then(markCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  const handlePickChar = (charId: CharacterId) => {
    if (!unlockedChars[charId]) return;
    onSelectChar(charId);
  };

  const handleCloseClick = () => {
    setLocalError('');
    onClearError();
    onClose();
  };

  const myPlayer = room?.players.find((p) => p.id === myId);
  const activeMyCharId: CharacterId = myPlayer?.character ?? safeSelectedChar;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 bg-tactical-grid backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="relative max-w-2xl w-full max-h-[94vh] overflow-y-auto bg-slate-900 border-2 border-cyan-400 clip-chamfer p-3.5 sm:p-5 shadow-[8px_8px_0px_#020617] text-left">
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-40" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex justify-between items-center mb-3 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 bg-cyan-500 text-slate-950 font-display text-[11px] font-black uppercase tracking-wider -skew-x-12 shrink-0">
                КООП 1–5
              </span>
              <h2 className="font-display text-sm sm:text-lg font-black text-white uppercase tracking-wide truncate">
                ОНЛАЙН ПРОТИВ БОССОВ
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCloseClick}
              className="arcade-btn px-2.5 py-1 bg-slate-800 border border-slate-600 text-slate-300 font-display text-xs cursor-pointer hover:border-cyan-400 shrink-0"
              aria-label="Закрыть"
            >
              ✕
            </button>
          </div>

          {/* Info notice */}
          {noticeMsg && (
            <div className="mb-3 p-2.5 bg-cyan-950/80 border border-cyan-400/80 text-cyan-200 text-xs font-display font-bold flex items-center justify-between gap-2">
              <span>{noticeMsg}</span>
              {onClearNotice && (
                <button
                  type="button"
                  onClick={onClearNotice}
                  className="text-cyan-300 hover:text-white px-1 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          )}

          {/* Error banner */}
          {displayedError && (
            <div className="mb-3 p-2.5 bg-rose-950/85 border border-rose-500 text-rose-200 text-xs font-display font-bold flex items-center justify-between gap-2">
              <span>⚠ {displayedError}</span>
              <button
                type="button"
                onClick={() => {
                  setLocalError('');
                  onClearError();
                }}
                className="text-rose-300 hover:text-white px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {!room ? (
            <>
              {/* Rule highlight */}
              <div className="mb-3 px-3 py-2 bg-slate-950/90 border border-cyan-500/40 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-1.5">
                <span>
                  Игрок: <strong className="text-cyan-300 font-display">{userProfile.displayName}</strong>
                </span>
                <span className="text-amber-300 font-display font-bold">
                  +50% HP и урона босса за каждого союзника (макс. 5)
                </span>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setTab('create');
                    setLocalError('');
                    onClearError();
                  }}
                  className={`arcade-btn py-2 font-display text-xs uppercase tracking-wider border-2 cursor-pointer font-bold ${
                    tab === 'create'
                      ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-500/60'
                  }`}
                >
                  ＋ СОЗДАТЬ ЛОББИ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('join');
                    setLocalError('');
                    onClearError();
                  }}
                  className={`arcade-btn py-2 font-display text-xs uppercase tracking-wider border-2 cursor-pointer font-bold ${
                    tab === 'join'
                      ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-500/60'
                  }`}
                >
                  🔑 ВОЙТИ ПО КОДУ
                </button>
              </div>

              {/* Hero selector */}
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-display uppercase tracking-wider text-slate-400">
                    ВАШ ПЕРСОНАЖ
                  </span>
                  <span
                    className="text-[11px] font-display font-bold"
                    style={{ color: CHARACTERS[safeSelectedChar].accentHex }}
                  >
                    {CHARACTERS[safeSelectedChar].name} · {CHARACTERS[safeSelectedChar].maxHp} HP
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1.5">
                  {ownedChars.map((c) => {
                    const active = c.id === safeSelectedChar;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handlePickChar(c.id)}
                        className={`shrink-0 w-20 p-1.5 bg-slate-950 border-2 transition cursor-pointer flex flex-col items-center ${
                          active
                            ? 'border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.4)]'
                            : 'border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="w-12 h-12">
                          <PreviewCanvas kind="char" id={c.id} active={active} />
                        </div>
                        <span
                          className="text-[9px] font-display font-bold truncate w-full text-center mt-0.5"
                          style={{ color: active ? c.accentHex : '#cbd5e1' }}
                        >
                          {c.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {tab === 'create' ? (
                <form onSubmit={handleCreateSubmit} className="space-y-3">
                  {/* Boss selector */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-display uppercase tracking-wider text-slate-400">
                        ВЫБЕРИТЕ БОССА
                      </span>
                      <span
                        className="text-[11px] font-display font-bold"
                        style={{ color: activeBoss.accentHex }}
                      >
                        {activeBoss.name} · {activeBoss.maxHp} HP · +{activeBoss.coinReward} 🪙
                      </span>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1.5">
                      {ENEMY_LIST.map((enemy) => {
                        const active = enemy.id === selectedEnemy;
                        return (
                          <button
                            key={enemy.id}
                            type="button"
                            onClick={() => onSelectBoss(enemy.id)}
                            className={`shrink-0 w-24 p-1.5 bg-slate-950 border-2 transition cursor-pointer flex flex-col items-center ${
                              active
                                ? 'border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                                : 'border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="w-14 h-12">
                              <PreviewCanvas
                                kind="enemy"
                                id={enemy.id}
                                active={active}
                                oldGt4Model={oldGt4Model}
                              />
                            </div>
                            <span
                              className="text-[9px] font-display font-bold truncate w-full text-center mt-0.5"
                              style={{ color: active ? enemy.accentHex : '#cbd5e1' }}
                            >
                              {enemy.name}
                            </span>
                            <span className="text-[9px] font-mono-num text-amber-300/90">
                              {enemy.maxHp} HP
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional password */}
                  <div className="bg-slate-950 border border-slate-800 p-2.5">
                    <label className="flex items-center gap-2 text-xs text-slate-300 font-display cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={hasPassword}
                        onChange={(e) => {
                          setHasPassword(e.target.checked);
                          if (!e.target.checked) setPassword('');
                        }}
                        className="accent-cyan-400 w-3.5 h-3.5"
                      />
                      <span>Закрыть лобби паролем (необязательно)</span>
                    </label>
                    {hasPassword && (
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        maxLength={24}
                        placeholder="Введите пароль..."
                        className="mt-2 w-full px-3 py-1.5 bg-slate-900 border border-slate-700 focus:border-cyan-400 outline-none text-xs text-white font-mono"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="arcade-btn clip-chamfer-sm w-full py-3 bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-400 hover:from-cyan-300 hover:to-cyan-300 disabled:opacity-60 border-2 border-cyan-100 text-slate-950 font-display text-sm font-black uppercase tracking-wider cursor-pointer"
                  >
                    {loading ? 'СОЗДАНИЕ ЛОББИ...' : '🌐 СОЗДАТЬ ЛОББИ С КОДОМ'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleJoinSubmit} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-display uppercase tracking-wider text-slate-400 mb-1">
                      КОД ЛОББИ (5 СИМВОЛОВ)
                    </label>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) =>
                        setJoinCode(
                          e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5)
                        )
                      }
                      placeholder="ABC12"
                      maxLength={5}
                      autoComplete="off"
                      className="w-full px-4 py-2.5 bg-slate-950 border-2 border-slate-700 focus:border-cyan-400 outline-none text-center text-2xl font-mono font-black tracking-[0.35em] text-cyan-300 uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-display uppercase tracking-wider text-slate-400 mb-1">
                      ПАРОЛЬ (ЕСЛИ УСТАНОВЛЕН)
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      maxLength={24}
                      placeholder="Оставьте пустым, если без пароля"
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 focus:border-cyan-400 outline-none text-xs text-white font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="arcade-btn clip-chamfer-sm w-full py-3 bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-400 hover:from-cyan-300 hover:to-cyan-300 disabled:opacity-60 border-2 border-cyan-100 text-slate-950 font-display text-sm font-black uppercase tracking-wider cursor-pointer"
                  >
                    {loading ? 'ПОДКЛЮЧЕНИЕ...' : '🚀 ВОЙТИ В ЛОББИ'}
                  </button>
                </form>
              )}
            </>
          ) : (
            /* IN-ROOM LOBBY VIEW */
            <div className="space-y-3">
              {/* Code bar */}
              <div className="bg-slate-950 border-2 border-cyan-500/60 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div>
                    <div className="text-[10px] font-display text-slate-400 uppercase tracking-wider">
                      КОД ЛОББИ
                    </div>
                    <div className="text-xl sm:text-2xl font-mono font-black tracking-[0.25em] text-cyan-300 leading-none mt-0.5">
                      {room.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className={`arcade-btn px-2.5 py-1.5 border text-[11px] font-display font-bold uppercase cursor-pointer ${
                      copied
                        ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 border-cyan-500/60 text-cyan-200'
                    }`}
                  >
                    {copied ? '✓ СКОПИРОВАНО' : '📋 КОПИРОВАТЬ'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {room.hasPassword && (
                    <span className="px-2 py-1 bg-amber-950/80 border border-amber-500/60 text-amber-300 text-[10px] font-display font-bold">
                      🔒 ПАРОЛЬ
                    </span>
                  )}
                  <span className="px-2.5 py-1 bg-cyan-950/90 border border-cyan-400/70 text-cyan-200 text-xs font-mono-num font-black">
                    👥 {room.players.length}/{maxPlayers}
                  </span>
                </div>
              </div>

              {/* Boss Scaling Panel */}
              <div className="bg-slate-950 border-2 border-amber-500/50 p-2.5 sm:p-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-14 h-14 shrink-0 bg-slate-900 border border-amber-500/40 p-1">
                      <PreviewCanvas
                        kind="enemy"
                        id={activeBoss.id}
                        active
                        oldGt4Model={oldGt4Model}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-display text-slate-400 uppercase tracking-wider">
                        БОСС {!isHost && '· ВЫБИРАЕТ ХОСТ'}
                      </div>
                      <div
                        className="font-display text-sm sm:text-base font-black truncate"
                        style={{ color: activeBoss.accentHex }}
                      >
                        {activeBoss.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num mt-0.5">
                        <span className="text-white font-bold">
                          ❤ {scaledBossHp} HP
                          {bonusPct > 0 && (
                            <span className="text-slate-400 font-normal ml-1">
                              (база {activeBoss.maxHp})
                            </span>
                          )}
                        </span>
                        <span className="text-amber-300 font-bold">
                          🪙 +{activeBoss.coinReward}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div
                      className={`px-2.5 py-1 border font-display text-xs font-black ${
                        bonusPct > 0
                          ? 'bg-rose-950/80 border-rose-400 text-rose-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {formatMultiplier(bossMult)} {bonusPct > 0 ? `(+${bonusPct}%)` : '(БАЗА)'}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-display">
                      HP и урон босса
                    </div>
                  </div>
                </div>

                {/* Host live boss picker */}
                {isHost && (
                  <div className="mt-2.5 pt-2 border-t border-slate-800">
                    <div className="text-[10px] font-display text-amber-300/90 uppercase tracking-wider mb-1">
                      СМЕНИТЬ БОССА
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {ENEMY_LIST.map((enemy) => {
                        const active = enemy.id === room.bossId;
                        return (
                          <button
                            key={enemy.id}
                            type="button"
                            onClick={() => onSelectBoss(enemy.id)}
                            className={`shrink-0 px-2 py-1 bg-slate-900 border text-[10px] font-display font-bold cursor-pointer transition flex items-center gap-1.5 ${
                              active
                                ? 'border-amber-400 text-amber-200 bg-amber-950/50'
                                : 'border-slate-700 text-slate-300 hover:border-amber-500/60'
                            }`}
                          >
                            <span
                              className="w-2 h-2 inline-block shrink-0"
                              style={{ backgroundColor: enemy.accentHex }}
                            />
                            <span className="whitespace-nowrap">{enemy.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Team Grid (5 slots) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-display uppercase tracking-wider text-slate-400">
                    КОМАНДА ({room.players.length}/{maxPlayers})
                  </span>
                  <span className="text-[10px] text-slate-400 font-display">
                    Передайте код друзьям для входа
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {room.players.map((p) => {
                    const hero = CHARACTERS[p.character] ?? CHARACTERS.videotaper;
                    const isMe = p.id === myId;
                    return (
                      <div
                        key={p.id}
                        className={`relative bg-slate-950 border-2 p-2 flex flex-col items-center text-center ${
                          isMe
                            ? 'border-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.28)]'
                            : p.isHost
                              ? 'border-amber-400/70'
                              : 'border-slate-700'
                        }`}
                      >
                        {isHost && !p.isHost && (
                          <button
                            type="button"
                            onClick={() => onKickPlayer(p.id)}
                            title="Исключить игрока"
                            className="absolute top-1 right-1 w-5 h-5 bg-rose-950 hover:bg-rose-600 border border-rose-500/70 text-rose-200 hover:text-white text-[10px] font-bold flex items-center justify-center cursor-pointer"
                          >
                            ✕
                          </button>
                        )}
                        <div className="w-12 h-12">
                          <PreviewCanvas kind="char" id={hero.id} active={isMe} />
                        </div>
                        <div className="text-[11px] font-display font-bold text-white truncate w-full mt-1">
                          {p.isHost && <span title="Хост">👑 </span>}
                          {p.name}
                        </div>
                        <div className="text-[9px] font-display truncate w-full" style={{ color: hero.accentHex }}>
                          {hero.name}
                        </div>
                        <div className="text-[9px] font-mono-num text-slate-400">
                          {hero.maxHp} HP {isMe ? '· ВЫ' : ''}
                        </div>
                        {p.postChoice === 'rematch' && (
                          <span className="mt-1 px-1.5 py-0.5 bg-emerald-950 border border-emerald-400/70 text-emerald-300 text-[8.5px] font-display font-bold">
                            ✓ ЕЩЁ РАЗ
                          </span>
                        )}
                        {p.postChoice === 'change' && (
                          <span className="mt-1 px-1.5 py-0.5 bg-cyan-950 border border-cyan-400/70 text-cyan-300 text-[8.5px] font-display font-bold">
                            🎭 В ЛОББИ
                          </span>
                        )}
                      </div>
                    );
                  })}

                  {Array.from({ length: emptySlots }).map((_, idx) => (
                    <div
                      key={`empty-${idx}`}
                      className="bg-slate-950/45 border-2 border-dashed border-slate-800 p-2 flex flex-col items-center justify-center text-center min-h-[108px]"
                    >
                      <span className="text-lg text-slate-700 font-display">+</span>
                      <span className="text-[9px] font-display text-slate-500 uppercase mt-0.5">
                        Свободно
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Local Character Picker inside room */}
              <div className="bg-slate-950/70 border border-slate-800 p-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-display uppercase tracking-wider text-slate-400">
                    СМЕНИТЬ ВАШЕГО ПЕРСОНАЖА
                  </span>
                  <span
                    className="text-[10px] font-display font-bold"
                    style={{ color: CHARACTERS[activeMyCharId].accentHex }}
                  >
                    {CHARACTERS[activeMyCharId].name}
                  </span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {ownedChars.map((c) => {
                    const active = c.id === activeMyCharId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handlePickChar(c.id)}
                        className={`shrink-0 px-2 py-1 bg-slate-900 border text-[10px] font-display font-bold cursor-pointer transition flex items-center gap-1.5 ${
                          active
                            ? 'border-cyan-400 text-cyan-200 bg-cyan-950/50'
                            : 'border-slate-700 text-slate-300 hover:border-cyan-500/60'
                        }`}
                      >
                        <span
                          className="w-2 h-2 inline-block shrink-0"
                          style={{ backgroundColor: c.accentHex }}
                        />
                        <span className="whitespace-nowrap">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {isHost ? (
                  <button
                    type="button"
                    onClick={onStartMatch}
                    className="arcade-btn clip-chamfer-sm flex-1 py-3 px-4 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 border-2 border-emerald-100 text-slate-950 font-display text-xs sm:text-sm font-black uppercase tracking-wider cursor-pointer"
                  >
                    ⚔️ НАЧАТЬ БОЙ{' '}
                    {room.players.length === 1
                      ? '(СОЛО)'
                      : `(${room.players.length} ИГР. · ${formatMultiplier(bossMult)})`}
                  </button>
                ) : (
                  <div className="flex-1 py-3 px-4 bg-slate-950 border-2 border-cyan-500/40 text-cyan-300 font-display text-xs font-bold uppercase tracking-wider text-center animate-pulse">
                    {room.phase === 'postmatch'
                      ? '⏳ ЖДЁМ ХОСТА (ВЫ МОЖЕТЕ МЕНЯТЬ ПЕРСОНАЖА)...'
                      : '⏳ ОЖИДАНИЕ СТАРТА ОТ ХОСТА...'}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="arcade-btn py-3 px-4 bg-slate-800 hover:bg-rose-950 border-2 border-slate-600 hover:border-rose-500 text-slate-200 hover:text-rose-200 font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  🚪 ВЫЙТИ ИЗ ЛОББИ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
