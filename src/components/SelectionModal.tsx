import React, { useEffect, useRef } from 'react';
import { drawLobbyDiorama, drawPreviewSprite } from '../canvas/renderSprites';
import { subscribeSpritesLoaded } from '../canvas/spriteLoader';
import { CHARACTER_LIST, CHARACTERS, ENEMIES, ENEMY_LIST } from '../data/roster';
import { BattleResult, CharacterId, EnemyId, GamePhase } from '../types/game';
import {
  CLOCKMAN_UNLOCK_PLAYTIME_SECONDS,
  UserProfile,
  isTvmanAchievementUnlocked,
  isInjuredTitanAchievementUnlocked,
  isInjuredSpeakermanAchievementUnlocked,
  loadScientistKilledByTitan,
  loadScientistKilledByTvman,
  loadGman4KilledAny,
  loadSpeakermanDamage,
  loadScientistKilledAny,
  loadSkullKilledAny,
  isMafiaAchievementUnlocked,
} from '../utils/userProfile';

interface PreviewCanvasProps {
  kind: 'char' | 'enemy';
  id: CharacterId | EnemyId;
  active?: boolean;
  oldGt4Model?: boolean;
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({ kind, id, active = false, oldGt4Model = false }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    let lastDraw = 0;

    const tick = (now: number) => {
      if (ref.current && now - lastDraw >= 32) {
        lastDraw = now;
        const t = (now - start) / 1000;
        drawPreviewSprite(ref.current, kind, id, t, oldGt4Model);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    const unsub = subscribeSpritesLoaded(() => {
      if (ref.current) {
        drawPreviewSprite(ref.current, kind, id, 0, oldGt4Model);
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      unsub();
    };
  }, [kind, id, oldGt4Model]);

  return (
    <canvas
      ref={ref}
      width={72}
      height={72}
      className={`w-14 h-14 sm:w-16 sm:h-16 bg-slate-950 border-2 shrink-0 clip-chamfer-sm ${
        active ? 'border-white/75' : 'border-slate-700'
      }`}
    />
  );
};

interface LobbyDioramaCanvasProps {
  articulatedKnees?: boolean;
  maxFps?: number;
}

const LobbyDioramaCanvas: React.FC<LobbyDioramaCanvasProps> = ({
  articulatedKnees = false,
  maxFps = 0,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const updateSize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(rect.width * dpr);
      const nextH = Math.round(rect.height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(wrap);

    let raf = 0;
    const start = performance.now();
    let lastDraw = 0;

    const minInterval = maxFps > 0 ? 1000 / maxFps : 0;
    const tolerance = minInterval > 0 ? Math.min(1.5, minInterval * 0.12) : 0;

    const tick = (now: number) => {
      if (canvasRef.current && (minInterval === 0 || now - lastDraw >= minInterval - tolerance)) {
        lastDraw = now;
        const t = (now - start) / 1000;
        drawLobbyDiorama(canvasRef.current, t, articulatedKnees);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    const unsub = subscribeSpritesLoaded(() => {
      if (canvasRef.current) {
        const t = (performance.now() - start) / 1000;
        drawLobbyDiorama(canvasRef.current, t, articulatedKnees);
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      unsub();
    };
  }, [articulatedKnees, maxFps]);

  return (
    <div ref={wrapRef} className="w-full h-full">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

interface SelectionModalProps {
  phase: GamePhase;
  selectedChar: CharacterId;
  selectedEnemy: EnemyId;
  forceLandscape: boolean;
  lastResult: BattleResult | null;
  coins?: number;
  userProfile?: UserProfile;
  oldGt4Model?: boolean;
  articulatedKnees?: boolean;
  maxFps?: number;
  playtimeSeconds?: number;
  unlockedChars: Record<string, boolean>;
  onSelectCharAndPlay: (charId: CharacterId) => void;
  onSelectEnemy: (enemyId: EnemyId) => void;
  onStartBattle: () => void;
  onToggleLandscape: () => void;
  onUnlockChar: (charId: CharacterId) => void;
  onSkipInjuredSpeakermanQuest?: () => void;
  onOpenSecretCode: () => void;
  onOpenAchievements: () => void;
  onOpenSettings?: () => void;
  onOpenCoop?: () => void;
  onOpenPvp?: () => void;
  onOpenSandbox?: () => void;
  onOpenSandboxCommands?: () => void;
}

export const SelectionModal: React.FC<SelectionModalProps> = ({
  phase,
  selectedChar,
  selectedEnemy,
  forceLandscape,
  coins = 0,
  userProfile,
  oldGt4Model = false,
  articulatedKnees = false,
  maxFps = 0,
  playtimeSeconds = 0,
  unlockedChars,
  onSelectCharAndPlay,
  onSelectEnemy,
  onStartBattle,
  onToggleLandscape,
  onUnlockChar,
  onSkipInjuredSpeakermanQuest,
  onOpenSecretCode,
  onOpenAchievements,
  onOpenSettings,
  onOpenCoop,
  onOpenPvp,
  onOpenSandbox,
  onOpenSandboxCommands,
}) => {
  if (phase === 'PLAYING' || phase === 'VICTORY' || phase === 'DEFEAT') return null;

  const currentHero = CHARACTERS[selectedChar];
  const currentBoss = ENEMIES[selectedEnemy];

  const modalTitle = 'ВЫБОР БОЙЦА';

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/90 bg-tactical-grid backdrop-blur-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 p-2 sm:p-4 overflow-y-auto sm:overflow-hidden">
      {/* Left Side: Animated Standoff Diorama (Injured Titans aiming at Watch Man Of Doom pinned by cyan beam, 1 unlit + 3 broken screens) */}
      <div className="relative w-full sm:w-[40%] lg:w-[44%] h-44 sm:h-[88vh] shrink-0 flex items-center justify-center pointer-events-none">
        <LobbyDioramaCanvas articulatedKnees={articulatedKnees} maxFps={maxFps} />
      </div>

      {/* Right Side: Character & Boss Selection Menu */}
      <div
        className="relative w-full sm:w-[60%] lg:w-[56%] max-w-2xl sm:ml-auto bg-slate-900/95 border-2 border-teal-400 clip-chamfer p-3 sm:p-4 text-center shadow-[8px_8px_0px_#020617] my-auto max-h-[95vh] overflow-y-auto"
      >
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-50" />

        <div className="relative z-10">
          {/* Very top secret button */}
          <div className="flex justify-end -mt-1 -mr-1 mb-1">
            <button
              type="button"
              onClick={onOpenSecretCode}
              className="text-slate-600 hover:text-teal-400 text-xs px-1.5 py-0.5 transition-colors cursor-pointer"
              title="Секрет"
            >
              .
            </button>
          </div>

          {/* Header */}
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <h1
                className="font-display text-lg sm:text-2xl font-black text-white tracking-wide uppercase"
                style={{ textShadow: '3px 3px 0px #020617' }}
              >
                {modalTitle}
              </h1>

              {/* Coins Counter Badge */}
              {typeof coins === 'number' && (
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/80 border-2 border-amber-400 clip-chamfer-sm text-amber-300 font-mono-num font-extrabold text-xs sm:text-sm shadow-[2px_2px_0px_#020617]"
                  title="Ваш баланс монет"
                >
                  <span className="text-sm sm:text-base leading-none">🪙</span>
                  <span>{coins}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {userProfile && (
                <div
                  className="px-2 py-1 bg-slate-950/90 border border-slate-700 clip-chamfer-sm text-[10px] sm:text-xs font-display text-slate-300 flex items-center gap-1"
                  title={userProfile.isTelegram ? `Привязано к Telegram ID: ${userProfile.id}` : `Гостевой ID: ${userProfile.id}`}
                >
                  <span>{userProfile.isTelegram ? '✈️' : '👤'}</span>
                  <span className="max-w-[110px] sm:max-w-[140px] truncate font-bold text-teal-300">
                    {userProfile.displayName}
                  </span>
                </div>
              )}
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="arcade-btn px-2.5 py-1 bg-teal-950/70 hover:bg-teal-900 border-2 border-teal-400 text-teal-200 text-xs font-bold cursor-pointer shrink-0 shadow-[2px_2px_0px_#020617]"
                  title="Открыть настройки игры"
                >
                  ⚙ Настройки
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAchievements}
                className="arcade-btn px-2.5 py-1 bg-purple-950/70 hover:bg-purple-900 border-2 border-purple-400 text-purple-200 text-xs font-bold cursor-pointer shrink-0 shadow-[2px_2px_0px_#020617]"
                title="Открыть достижения"
              >
                🏆 Отчивки
              </button>
              <button
                type="button"
                onClick={onToggleLandscape}
                className={`arcade-btn px-2.5 py-1 border-2 text-xs font-bold cursor-pointer shrink-0 ${
                  forceLandscape
                    ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                    : 'bg-slate-800 border-slate-600 text-cyan-200 hover:border-cyan-400'
                }`}
              >
                ↔ Гориз.
              </button>
            </div>
          </div>

          {/* Heroes */}
          <div className="text-left mb-1.5">
            <span className="font-display text-xs text-teal-300 tracking-wide">ГЕРОИ</span>
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5 mb-3 text-left">
            {CHARACTER_LIST.map((char) => {
              const isSelected = selectedChar === char.id;
              const isUnlocked = Boolean(unlockedChars[char.id]);
              const price = char.coinPrice ?? 0;
              const canAfford = coins >= price;
              return (
                <div
                  key={char.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (isUnlocked) {
                      onSelectCharAndPlay(char.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && isUnlocked) {
                      e.preventDefault();
                      onSelectCharAndPlay(char.id);
                    }
                  }}
                  style={{
                    borderColor: isSelected ? char.accentHex : undefined,
                  }}
                  className={`arcade-card p-2.5 bg-slate-950 border-2 flex flex-col justify-between gap-2 ${
                    isUnlocked ? 'cursor-pointer' : 'opacity-85'
                  } ${
                    isSelected
                      ? 'bg-slate-900'
                      : 'border-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <PreviewCanvas kind="char" id={char.id} active={isSelected} />
                    <div className="min-w-0 flex-1">
                      <div
                        className="font-display text-sm leading-tight truncate flex items-center gap-1.5"
                        style={{ color: char.accentHex }}
                      >
                        <span>{char.name}</span>
                        {!isUnlocked && <span className="text-xs">🔒</span>}
                      </div>
                      <div className="mt-1 text-xs font-mono-num font-bold text-slate-200">
                        {char.maxHp} HP
                        {char.maxShield > 0 && (
                          <span className="text-sky-300"> · {char.maxShield} ЩИТ</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {char.id === 'titan' &&
                    (Boolean(unlockedChars['injured_titan']) ||
                      isInjuredTitanAchievementUnlocked(userProfile?.id ?? 'guest')) &&
                    (() => {
                      const isInjuredTitanUnlocked = Boolean(unlockedChars['injured_titan']);
                      const injuredTitanPrice = 5500;
                      const canAffordInjuredTitan = coins >= injuredTitanPrice;
                      return (
                        <div className="mb-2 pt-2 border-t border-sky-500/30">
                          {isInjuredTitanUnlocked ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectCharAndPlay('injured_titan');
                              }}
                              className="arcade-btn w-full py-1.5 bg-sky-600 hover:bg-sky-500 border border-sky-300 text-white font-display text-xs tracking-wider uppercase cursor-pointer"
                            >
                              ▶ ИГРАТЬ (Injured Titan Camera Man)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUnlockChar('injured_titan');
                              }}
                              disabled={!canAffordInjuredTitan}
                              className={`arcade-btn w-full py-1.5 font-display text-xs tracking-wider uppercase flex items-center justify-center gap-1 ${
                                canAffordInjuredTitan
                                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                  : 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              <span>🔓 КУПИТЬ Injured Titan Camera Man</span>
                              <span className="font-mono-num font-black">({injuredTitanPrice} 🪙)</span>
                            </button>
                          )}
                        </div>
                      );
                    })()}

                  {char.id === 'tvman' &&
                    (Boolean(unlockedChars['injured_tvman']) ||
                      isTvmanAchievementUnlocked(userProfile?.id ?? 'guest')) &&
                    (() => {
                    const isInjuredUnlocked = Boolean(unlockedChars['injured_tvman']);
                    const injuredPrice = 3500;
                    const canAffordInjured = coins >= injuredPrice;
                    return (
                      <div className="mb-2 pt-2 border-t border-purple-500/30">
                        {isInjuredUnlocked ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCharAndPlay('injured_tvman');
                            }}
                            className="arcade-btn w-full py-1.5 bg-purple-600 hover:bg-purple-500 border border-purple-300 text-white font-display text-xs tracking-wider uppercase cursor-pointer"
                          >
                            ▶ ИГРАТЬ (Injured TV Man)
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUnlockChar('injured_tvman');
                            }}
                            disabled={!canAffordInjured}
                            className={`arcade-btn w-full py-1.5 font-display text-xs tracking-wider uppercase flex items-center justify-center gap-1 ${
                              canAffordInjured
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                : 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <span>🔓 КУПИТЬ Injured TV Man</span>
                            <span className="font-mono-num font-black">({injuredPrice} 🪙)</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {char.id === 'speakerman' &&
                    (() => {
                      const uid = userProfile?.id ?? 'guest';
                      const isOverloadedUnlocked = Boolean(unlockedChars['injured_speakerman']);
                      const isQuestDone = isInjuredSpeakermanAchievementUnlocked(uid);
                      const overloadedPrice = 17500;
                      const skipPrice = 15000;
                      const canAffordOverloaded = coins >= overloadedPrice;
                      const canSkipQuest = coins >= skipPrice;
                      const sciTitan = Math.min(2, loadScientistKilledByTitan(uid));
                      const sciTv = Math.min(5, loadScientistKilledByTvman(uid));
                      const gt4 = Math.min(5, loadGman4KilledAny(uid));
                      const spDmg = Math.min(10000, loadSpeakermanDamage(uid));
                      return (
                        <div className="mb-1 pt-2 border-t border-rose-500/35">
                          {isOverloadedUnlocked ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectCharAndPlay('injured_speakerman');
                              }}
                              className="arcade-btn w-full py-1.5 bg-rose-600 hover:bg-rose-500 border border-rose-300 text-white font-display text-[11px] leading-tight tracking-wide uppercase cursor-pointer"
                            >
                              ▶ ИГРАТЬ (Injured Overloaded Speaker Man)
                            </button>
                          ) : isQuestDone ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUnlockChar('injured_speakerman');
                              }}
                              disabled={!canAffordOverloaded}
                              className={`arcade-btn w-full py-1.5 font-display text-[11px] leading-tight tracking-wide uppercase flex flex-wrap items-center justify-center gap-1 ${
                                canAffordOverloaded
                                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                  : 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              <span>🔓 КУПИТЬ Injured Overloaded Speaker</span>
                              <span className="font-mono-num font-black">({overloadedPrice} 🪙)</span>
                            </button>
                          ) : (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="bg-rose-950/35 border border-rose-500/40 p-1.5 text-[10px] space-y-1"
                            >
                              <div className="flex items-center justify-between gap-1 text-rose-200 font-display font-bold">
                                <span className="truncate">🔒 Injured Overloaded Speaker</span>
                                <span className="font-mono-num text-amber-300 shrink-0">17500 🪙</span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] font-mono-num text-slate-300">
                                <span className={sciTitan >= 2 ? 'text-emerald-300' : ''}>
                                  Sci (UTCM): {sciTitan}/2
                                </span>
                                <span className={sciTv >= 5 ? 'text-emerald-300' : ''}>
                                  Sci (UTTVM): {sciTv}/5
                                </span>
                                <span className={gt4 >= 5 ? 'text-emerald-300' : ''}>
                                  G-T 4.0: {gt4}/5
                                </span>
                                <span className={spDmg >= 10000 ? 'text-emerald-300' : ''}>
                                  Урон: {spDmg}/10k
                                </span>
                              </div>
                              {onSkipInjuredSpeakermanQuest && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSkipInjuredSpeakermanQuest();
                                  }}
                                  disabled={!canSkipQuest}
                                  className={`arcade-btn w-full py-1 font-display text-[10px] uppercase flex items-center justify-center gap-1 ${
                                    canSkipQuest
                                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                      : 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  <span>⏩ Скипнуть квест</span>
                                  <span className="font-mono-num font-black">({skipPrice} 🪙)</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                  {char.id === 'clockman' && !isUnlocked && (() => {
                    const mins = Math.floor(Math.min(CLOCKMAN_UNLOCK_PLAYTIME_SECONDS, playtimeSeconds) / 60);
                    const secs = Math.floor(Math.min(CLOCKMAN_UNLOCK_PLAYTIME_SECONDS, playtimeSeconds) % 60);
                    const pct = Math.min(100, (playtimeSeconds / CLOCKMAN_UNLOCK_PLAYTIME_SECONDS) * 100);
                    return (
                      <div className="bg-amber-950/35 border border-amber-500/40 px-2 py-1 text-[10px]">
                        <div className="flex items-center justify-between text-amber-200 font-bold mb-0.5">
                          <span>⏳ 1 час в игре</span>
                          <span className="font-mono-num">
                            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')} / 60:00
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-900 overflow-hidden">
                          <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })()}

                  {char.id === 'mafia' && !isUnlocked && (() => {
                    const uid = userProfile?.id ?? 'guest';
                    const hasExec = Boolean(unlockedChars['executioner']);
                    const sciAny = Math.min(2, loadScientistKilledAny(uid));
                    const skullAny = Math.min(5, loadSkullKilledAny(uid));
                    return (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-lime-950/35 border border-lime-500/45 px-2 py-1.5 text-[10px] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1 text-lime-300 font-display font-bold">
                          <span className="truncate">🏆 Достижение «The Mafia»</span>
                        </div>
                        <div className="grid grid-cols-1 gap-0.5 text-[9.5px] font-mono-num text-slate-300">
                          <span className={hasExec ? 'text-emerald-300' : ''}>
                            • Semi-Titan Executioner: {hasExec ? '1/1 ✅' : '0/1'}
                          </span>
                          <span className={sciAny >= 2 ? 'text-emerald-300' : ''}>
                            • Scientist Toilet: {sciAny >= 2 ? '2/2 ✅' : `${sciAny}/2`}
                          </span>
                          <span className={skullAny >= 5 ? 'text-emerald-300' : ''}>
                            • Skull Toilet: {skullAny >= 5 ? '5/5 ✅' : `${skullAny}/5`}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCharAndPlay(char.id);
                      }}
                      style={{ backgroundColor: char.accentHex }}
                      className="arcade-btn w-full py-1.5 font-display text-xs text-slate-950 tracking-wider uppercase cursor-pointer"
                    >
                      ▶ ИГРАТЬ
                    </button>
                  ) : char.id === 'mafia' ? (
                    (() => {
                      const uid = userProfile?.id ?? 'guest';
                      const mafiaDone = isMafiaAchievementUnlocked(uid, Boolean(unlockedChars['executioner']));
                      return (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (mafiaDone) onUnlockChar('mafia');
                          }}
                          disabled={!mafiaDone}
                          className={`arcade-btn w-full py-1.5 font-display text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 ${
                            mafiaDone
                              ? 'bg-lime-400 hover:bg-lime-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {mafiaDone ? '🏆 ПОЛУЧИТЬ (БЕСПЛАТНО)' : '🔒 ЗА ДОСТИЖЕНИЕ'}
                        </button>
                      );
                    })()
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnlockChar(char.id);
                      }}
                      disabled={!canAfford}
                      className={`arcade-btn w-full py-1.5 font-display text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <span>🔓 КУПИТЬ</span>
                      <span className="font-mono-num font-black">({price} 🪙)</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bosses */}
          <div className="text-left mb-1.5">
            <span className="font-display text-xs text-amber-300 tracking-wide">БОССЫ</span>
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5 mb-3.5 text-left">
            {ENEMY_LIST.map((enemy) => {
              const isSelected = selectedEnemy === enemy.id;
              return (
                <div
                  key={enemy.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectEnemy(enemy.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectEnemy(enemy.id);
                    }
                  }}
                  style={{
                    borderColor: isSelected ? enemy.accentHex : undefined,
                  }}
                  className={`arcade-card cursor-pointer p-2.5 bg-slate-950 border-2 ${
                    isSelected
                      ? 'bg-slate-900'
                      : 'border-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <PreviewCanvas kind="enemy" id={enemy.id} active={isSelected} oldGt4Model={oldGt4Model} />
                    <div className="min-w-0 flex-1">
                      <div
                        className="font-display text-sm leading-tight truncate"
                        style={{ color: enemy.accentHex }}
                      >
                        {enemy.name}
                      </div>
                      <div className="mt-1 text-xs font-mono-num font-bold text-slate-200">
                        {enemy.maxHp} HP
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Matchup & Start Button */}
          <div className="bg-slate-950 border-2 border-slate-700 p-2.5 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold flex-wrap justify-center">
              <span className="font-display" style={{ color: currentHero.accentHex }}>
                {currentHero.name}
              </span>
              <span className="px-2 py-0.5 bg-rose-600 text-white font-display text-xs -skew-x-12">
                VS
              </span>
              <span className="font-display" style={{ color: currentBoss.accentHex }}>
                {currentBoss.name}
              </span>
            </div>

            <button
              type="button"
              onClick={onStartBattle}
              className="arcade-btn clip-chamfer-sm w-full sm:w-auto px-7 py-2 bg-teal-400 hover:bg-teal-300 border-2 border-teal-200 text-slate-950 font-display text-sm tracking-wider uppercase cursor-pointer"
            >
              ▶ В БОЙ
            </button>
          </div>

          {/* Online Co-op Boss Mode Button directly under Play */}
          {onOpenCoop && (
            <div className="mt-2.5">
              <button
                type="button"
                onClick={onOpenCoop}
                className="arcade-btn w-full py-2.5 px-4 bg-gradient-to-r from-cyan-500 via-teal-500 to-sky-500 hover:from-cyan-400 hover:via-teal-400 hover:to-sky-400 border-2 border-cyan-200 text-slate-950 font-display text-xs sm:text-sm tracking-wider uppercase cursor-pointer flex items-center justify-center gap-2.5 shadow-[0_0_16px_rgba(34,211,238,0.35)] clip-chamfer-sm"
              >
                <span className="text-base sm:text-lg">🌐</span>
                <span className="font-black">ИГРАТЬ ОНЛАЙН</span>
                <span className="px-1.5 py-0.5 bg-slate-950/85 border border-cyan-300 text-[10px] text-cyan-200 uppercase font-mono">
                  1–5 ИГР. · БОССЫ
                </span>
              </button>
            </div>
          )}

          {/* PvP Mode Button at bottom of lobby */}
          <div className="mt-2.5 pt-2.5 border-t-2 border-slate-800">
            <button
              type="button"
              onClick={onOpenPvp}
              className="arcade-btn w-full py-2.5 px-4 bg-gradient-to-r from-rose-600 via-purple-600 to-rose-600 hover:from-rose-500 hover:via-purple-500 hover:to-rose-500 border-2 border-rose-300 text-white font-display text-xs sm:text-sm tracking-wider uppercase cursor-pointer flex items-center justify-center gap-2.5 shadow-[0_0_15px_rgba(225,29,72,0.35)] clip-chamfer-sm"
            >
              <span className="text-base sm:text-lg">⚔️</span>
              <span className="font-black">ОНЛАЙН ПВП (КОМНАТА НА 2 ИГРОКА)</span>
              <span className="px-1.5 py-0.5 bg-rose-950/80 border border-rose-400 text-[10px] text-rose-200 uppercase font-mono">
                1 VS 1
              </span>
            </button>
          </div>

          {/* Commands (above) & Sandbox (very bottom) */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-800 flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenSandboxCommands}
              className="arcade-btn w-full py-2 px-4 bg-slate-950 hover:bg-slate-800 border-2 border-cyan-500/75 text-cyan-200 font-display text-xs sm:text-sm tracking-wider uppercase cursor-pointer flex items-center justify-center gap-2 clip-chamfer-sm"
            >
              <span>📜</span>
              <span className="font-bold">КОМАНДЫ</span>
            </button>

            <button
              type="button"
              onClick={onOpenSandbox}
              className="arcade-btn w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-600 hover:from-emerald-500 hover:via-teal-400 hover:to-cyan-500 border-2 border-cyan-200 text-slate-950 font-display text-xs sm:text-sm tracking-wider uppercase cursor-pointer flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(34,211,238,0.28)] clip-chamfer-sm"
            >
              <span className="text-base sm:text-lg">🧪</span>
              <span className="font-black">SANDBOX</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
