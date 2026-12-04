import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundFX } from './audio/soundFx';
import { ArenaEngine } from './canvas/arenaEngine';
import { BottomHud } from './components/BottomHud';
import { SelectionModal } from './components/SelectionModal';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { PvpModal } from './components/PvpModal';
import { TopHud } from './components/TopHud';
import { FpsCounter } from './components/FpsCounter';
import { SecretCodeModal } from './components/SecretCodeModal';
import { AchievementsModal } from './components/AchievementsModal';
import { SandboxCommandsModal } from './components/SandboxCommandsModal';
import { SandboxConsole } from './components/SandboxConsole';
import { parseSandboxCommand } from './utils/sandboxCommands';
import { CHARACTERS, ENEMIES } from './data/roster';
import {
  BattleResult,
  CharacterId,
  EnemyId,
  GamePhase,
  HudSnapshot,
  PvpRoomSummary,
} from './types/game';
import { pvpClient } from './network/pvpClient';
import {
  CLOCKMAN_UNLOCK_PLAYTIME_SECONDS,
  getCustomNickname,
  getUserProfile,
  loadLocalCoins,
  loadPlaytimeSeconds,
  savePlaytimeSeconds,
  setCustomNickname,
  loadUnlockedChars,
  syncFullProfile,
  saveProfileEverywhere,
  buildLocalProfileSnapshot,
  parseProgressCode,
  redeemGiftCode,
  addTvmanDamage,
  markJuggernautKilledByTvman,
  isTvmanAchievementUnlocked,
  unlockTvmanAchievement,
  addTitanDamage,
  markDetainerKilledByTitan,
  isInjuredTitanAchievementUnlocked,
  unlockInjuredTitanAchievement,
  UserProfile,
} from './utils/userProfile';

function buildInitialHud(charId: CharacterId, enemyId: EnemyId): HudSnapshot {
  const hero = CHARACTERS[charId];
  const boss = ENEMIES[enemyId];
  return {
    playerName: hero.name,
    playerHp: hero.maxHp,
    playerMaxHp: hero.maxHp,
    playerShield: hero.maxShield,
    playerMaxShield: hero.maxShield,
    playerColor: hero.accentHex,
    bossName: boss.name,
    bossHp: boss.maxHp,
    bossMaxHp: boss.maxHp,
    bossColor: boss.accentHex,
    cooldowns: hero.skills.map(() => 0),
    maxCooldowns: hero.skills.map((s) => s.cooldown),
    activeSkills: hero.skills,
    titanBattleMode: false,
    tvmanScreenMode: charId === 'tvman' ? 'red' : undefined,
    tvmanSwordLost: false,
    damageDealt: 0,
    elapsedSeconds: 0,
  };
}

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const sfxRef = useRef<SoundFX>(new SoundFX());

  const [phase, setPhase] = useState<GamePhase>('MENU');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('videotaper');
  const [selectedEnemy, setSelectedEnemy] = useState<EnemyId>('gman4');
  const [forceLandscape, setForceLandscape] = useState(false);
  const [muted, setMuted] = useState(false);
  const [articulatedKnees, setArticulatedKnees] = useState(false);
  const [oldGt4Model, setOldGt4Model] = useState(() => {
    try {
      return localStorage.getItem('titan_arena_old_gt4') === 'true';
    } catch {
      return false;
    }
  });
  const [showFps, setShowFps] = useState(() => {
    try {
      return localStorage.getItem('titan_arena_show_fps') === 'true';
    } catch {
      return false;
    }
  });
  const [maxFps, setMaxFps] = useState<number>(() => {
    try {
      const raw = Number(localStorage.getItem('titan_arena_max_fps') ?? '0');
      return [0, 30, 60, 120, 220].includes(raw) ? raw : 0;
    } catch {
      return 0;
    }
  });
  const [autoAim, setAutoAim] = useState(() => {
    try {
      return localStorage.getItem('titan_arena_auto_aim') === 'true';
    } catch {
      return false;
    }
  });
  const [clockmanSkipFar, setClockmanSkipFar] = useState(() => {
    try {
      return localStorage.getItem('titan_arena_clockman_skip_far') === 'true';
    } catch {
      return false;
    }
  });
  const [userProfile, setUserProfile] = useState<UserProfile>(() => getUserProfile());
  const [customNickname, setCustomNicknameState] = useState<string>(() => getCustomNickname());
  const [coins, setCoins] = useState<number>(() => loadLocalCoins(getUserProfile().id));
  const [playtimeSeconds, setPlaytimeSeconds] = useState<number>(() => loadPlaytimeSeconds(getUserProfile().id));
  const [unlockedChars, setUnlockedChars] = useState<Record<string, boolean>>(() => {
    const initial = loadUnlockedChars(getUserProfile().id);
    if (loadPlaytimeSeconds(getUserProfile().id) >= CLOCKMAN_UNLOCK_PLAYTIME_SECONDS) {
      initial.clockman = true;
    }
    return initial;
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pvpOpen, setPvpOpen] = useState(false);
  const [secretCodeModalOpen, setSecretCodeModalOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);
  const [sandboxChar, setSandboxChar] = useState<CharacterId>('videotaper');
  const [sandboxConsoleOpen, setSandboxConsoleOpen] = useState(false);
  const [sandboxCommandsOpen, setSandboxCommandsOpen] = useState(false);
  const [sandboxDraftCommand, setSandboxDraftCommand] = useState('');
  const [lastResult, setLastResult] = useState<BattleResult | null>(null);
  const [grantBanner, setGrantBanner] = useState<string | null>(null);
  const lastSyncRef = useRef<number>(0);
  const unlockedCharsRef = useRef(unlockedChars);
  const [hud, setHud] = useState<HudSnapshot>(() => buildInitialHud('videotaper', 'gman4'));

  const activeChar: CharacterId = isSandbox ? sandboxChar : selectedChar;

  useEffect(() => {
    unlockedCharsRef.current = unlockedChars;
  }, [unlockedChars]);

  const awardVictoryCoinRef = useRef<(enemyId?: EnemyId) => void>(() => {});

  const awardVictoryCoin = useCallback((enemyId?: EnemyId) => {
    const reward = enemyId && ENEMIES[enemyId] ? ENEMIES[enemyId].coinReward : 150;
    setCoins((prev) => {
      const next = prev + reward;
      const snapshot = buildLocalProfileSnapshot(userProfile.id);
      saveProfileEverywhere(userProfile.id, {
        ...snapshot,
        coins: next,
        unlockedChars,
        updatedAt: Date.now(),
      });
      return next;
    });
  }, [userProfile.id, unlockedChars]);

  useEffect(() => {
    awardVictoryCoinRef.current = awardVictoryCoin;
  }, [awardVictoryCoin]);

  const handleUnlockChar = useCallback((charId: CharacterId) => {
    const charDef = CHARACTERS[charId];
    if (!charDef || unlockedChars[charId]) return;
    const price = charDef.coinPrice ?? 0;
    if (coins >= price) {
      if (charId === 'clockman') {
        sfxRef.current.init();
        sfxRef.current.clockmanSfx();
      }
      setCoins((prev) => {
        const next = Math.max(0, prev - price);
        setUnlockedChars((prevUnlocked) => {
          const nextUnlocked = { ...prevUnlocked, [charId]: true };
          const snapshot = buildLocalProfileSnapshot(userProfile.id);
          saveProfileEverywhere(userProfile.id, {
            ...snapshot,
            coins: next,
            unlockedChars: nextUnlocked,
            updatedAt: Date.now(),
          });
          return nextUnlocked;
        });
        return next;
      });
    }
  }, [coins, userProfile.id, unlockedChars]);

  const handleAddBonusCoins = useCallback((amount: number) => {
    setCoins((prev) => {
      const next = prev + amount;
      const snapshot = buildLocalProfileSnapshot(userProfile.id);
      saveProfileEverywhere(userProfile.id, {
        ...snapshot,
        coins: next,
        unlockedChars,
        updatedAt: Date.now(),
      });
      return next;
    });
  }, [userProfile.id, unlockedChars]);

  // Synchronize profile (coins, characters, achievements, nickname, playtime) and claim /give grants
  const runProfileSync = useCallback((force: boolean = false) => {
    const now = Date.now();
    if (!force && now - lastSyncRef.current < 4000) return;
    lastSyncRef.current = now;
    syncFullProfile(userProfile.id, userProfile.username).then((synced) => {
      setCoins(synced.coins);
      setPlaytimeSeconds(synced.playtimeSeconds || 0);
      setUnlockedChars(synced.unlockedChars);
      if (synced.customNickname) {
        setCustomNicknameState(synced.customNickname);
        setUserProfile(getUserProfile());
      }
      if (synced.claimedGrant) {
        const parts: string[] = [];
        if (synced.claimedGrant.coins > 0) {
          parts.push(`+${synced.claimedGrant.coins} 🪙`);
        }
        if (synced.claimedGrant.units.length > 0) {
          if (synced.claimedGrant.units.includes('clockman')) {
            sfxRef.current.init();
            sfxRef.current.clockmanSfx();
          }
          const names = synced.claimedGrant.units.map(
            (id) => CHARACTERS[id as CharacterId]?.name || id
          );
          parts.push(names.join(', '));
        }
        if (parts.length > 0) {
          setGrantBanner(`🎁 Выдано от @perezC4el: ${parts.join(' · ')}`);
          setTimeout(() => setGrantBanner(null), 6000);
        }
      }
    });
  }, [userProfile.id, userProfile.username]);

  useEffect(() => {
    runProfileSync(true);
  }, [runProfileSync]);

  // Track active in-game playtime every second and unlock Titan Clock Man at 1 hour (3600s)
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setPlaytimeSeconds((prev) => {
        const next = prev + 1;
        savePlaytimeSeconds(userProfile.id, next);
        if (next >= CLOCKMAN_UNLOCK_PLAYTIME_SECONDS && !unlockedCharsRef.current.clockman) {
          sfxRef.current.init();
          sfxRef.current.clockmanSfx();
          setUnlockedChars((prevUnlocked) => {
            if (prevUnlocked.clockman) return prevUnlocked;
            const updated = { ...prevUnlocked, clockman: true };
            const snapshot = buildLocalProfileSnapshot(userProfile.id);
            saveProfileEverywhere(userProfile.id, {
              ...snapshot,
              unlockedChars: updated,
              playtimeSeconds: next,
              updatedAt: Date.now(),
            });
            return updated;
          });
          setGrantBanner('⏳ 1 час в игре! Titan Clock Man разблокирован!');
          setTimeout(() => setGrantBanner(null), 6500);
        } else if (next % 30 === 0) {
          const snapshot = buildLocalProfileSnapshot(userProfile.id);
          saveProfileEverywhere(userProfile.id, {
            ...snapshot,
            playtimeSeconds: next,
            updatedAt: Date.now(),
          });
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [userProfile.id]);

  useEffect(() => {
    if (phase !== 'MENU') return;
    runProfileSync(false);
    const onFocus = () => runProfileSync(false);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runProfileSync(false);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') {
        runProfileSync(false);
      }
    }, 10000);
    return () => {
      clearInterval(poll);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [phase, runProfileSync]);

  useEffect(() => {
    engineRef.current?.setArticulatedKnees(articulatedKnees);
  }, [articulatedKnees]);

  useEffect(() => {
    engineRef.current?.setOldGt4Model(oldGt4Model);
  }, [oldGt4Model]);

  useEffect(() => {
    engineRef.current?.setAutoAim(autoAim);
  }, [autoAim]);

  useEffect(() => {
    engineRef.current?.setClockmanSkipFar(clockmanSkipFar);
  }, [clockmanSkipFar]);

  useEffect(() => {
    engineRef.current?.setMaxFps(maxFps);
  }, [maxFps]);

  useEffect(() => {
    if (phase === 'MENU') {
      sfxRef.current.setBgmMode('menu', false);
    } else if (phase === 'PLAYING') {
      sfxRef.current.setBgmMode(activeChar === 'clockman' ? 'clockman_battle' : 'battle', true);
    } else {
      sfxRef.current.setBgmMode('none');
    }
  }, [phase, activeChar]);

  useEffect(() => {
    const unlock = () => {
      sfxRef.current.resumeBgmOnGesture();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Initialize ArenaEngine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ArenaEngine(
      canvas,
      sfxRef.current,
      (snapshot) => setHud(snapshot),
      (result) => {
        if (engineRef.current?.isSandboxMode) return;
        setLastResult(result);
        setPhase(result.outcome);
        if (result.charId === 'tvman' && !result.pvpOpponentName) {
          if (result.damageDealt > 0) {
            addTvmanDamage(userProfile.id, result.damageDealt);
          }
          if (result.enemyId === 'astrojuggernaut' && result.outcome === 'VICTORY') {
            markJuggernautKilledByTvman(userProfile.id);
          }
          if (isTvmanAchievementUnlocked(userProfile.id)) {
            unlockTvmanAchievement(userProfile.id);
          }
          const updatedSnapshot = buildLocalProfileSnapshot(userProfile.id);
          saveProfileEverywhere(userProfile.id, {
            ...updatedSnapshot,
            updatedAt: Date.now(),
          });
        }
        if (result.charId === 'titan' && !result.pvpOpponentName) {
          if (result.damageDealt > 0) {
            addTitanDamage(userProfile.id, result.damageDealt);
          }
          if (result.enemyId === 'detainer' && result.outcome === 'VICTORY') {
            markDetainerKilledByTitan(userProfile.id);
          }
          if (isInjuredTitanAchievementUnlocked(userProfile.id)) {
            unlockInjuredTitanAchievement(userProfile.id);
          }
          const updatedSnapshot = buildLocalProfileSnapshot(userProfile.id);
          saveProfileEverywhere(userProfile.id, {
            ...updatedSnapshot,
            updatedAt: Date.now(),
          });
        }
        if (result.outcome === 'VICTORY' && !result.pvpOpponentName) {
          awardVictoryCoinRef.current(result.enemyId);
        }
      }
    );
    engine.setArticulatedKnees(articulatedKnees);
    engine.setOldGt4Model(oldGt4Model);
    engine.setAutoAim(autoAim);
    engine.setClockmanSkipFar(clockmanSkipFar);
    engine.setMaxFps(maxFps);
    engineRef.current = engine;

    const resizeCanvas = () => {
      const stage = stageRef.current;
      if (!stage) return;
      engine.resize(stage.clientWidth, stage.clientHeight);
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    if (stageRef.current) {
      observer.observe(stageRef.current);
    }
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      observer.disconnect();
      engine.stop();
      engineRef.current = null;
    };
  }, []);

  // Sync forceLandscape mode to engine and resize canvas
  useEffect(() => {
    engineRef.current?.setForceLandscape(forceLandscape);
    const stage = stageRef.current;
    if (stage && engineRef.current) {
      const raf = requestAnimationFrame(() => {
        engineRef.current?.resize(stage.clientWidth, stage.clientHeight);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [forceLandscape]);

  const startBattle = useCallback(
    (charId: CharacterId, enemyId: EnemyId) => {
      sfxRef.current.init();
      setIsSandbox(false);
      setSandboxConsoleOpen(false);
      setSelectedChar(charId);
      setSelectedEnemy(enemyId);
      setLastResult(null);
      setHud(buildInitialHud(charId, enemyId));
      setPhase('PLAYING');
      engineRef.current?.startBattle(charId, enemyId);
    },
    []
  );

  const startSandbox = useCallback(() => {
    sfxRef.current.init();
    setIsSandbox(true);
    setSandboxChar(selectedChar);
    setSandboxConsoleOpen(false);
    setSandboxCommandsOpen(false);
    setSandboxDraftCommand('');
    setLastResult(null);
    setHud({
      ...buildInitialHud(selectedChar, selectedEnemy),
      bossName: 'SANDBOX · ПУСТО',
      bossHp: 0,
      bossMaxHp: 1,
      isSandbox: true,
      sandboxTimeStopped: false,
      sandboxHasEnemy: false,
    });
    setPhase('PLAYING');
    engineRef.current?.startSandbox(selectedChar);
  }, [selectedChar, selectedEnemy]);

  const handleRunSandboxCommand = useCallback(
    (raw: string): { ok: boolean; message: string } => {
      const engine = engineRef.current;
      if (!engine || !engine.isSandboxMode) {
        return { ok: false, message: 'Команды работают только в режиме Sandbox.' };
      }
      const parsed = parseSandboxCommand(raw);
      switch (parsed.kind) {
        case 'game': {
          engine.sandboxSetCharacter(parsed.charId);
          setSandboxChar(parsed.charId);
          return { ok: true, message: `Персонаж: ${CHARACTERS[parsed.charId].name}` };
        }
        case 'spawn_enemy': {
          engine.sandboxSpawnBoss(parsed.enemyId);
          return { ok: true, message: `Заспавнен: ${ENEMIES[parsed.enemyId].name}` };
        }
        case 'spawn_dummy': {
          engine.sandboxSpawnDummy();
          return { ok: true, message: 'Заспавнен: Dummy (1000 HP)' };
        }
        case 'spawn_hero_dummy': {
          engine.sandboxSpawnHeroDummy(parsed.charId);
          const hero = CHARACTERS[parsed.charId];
          return { ok: true, message: `Заспавнен Dummy: ${hero.name} (${hero.maxHp} HP)` };
        }
        case 'time': {
          engine.sandboxSetTimeStop(parsed.stopped);
          return {
            ok: true,
            message: parsed.stopped ? '⏳ Время остановлено' : '▶ Время восстановлено',
          };
        }
        case 'clear': {
          engine.sandboxClearEnemy();
          return { ok: true, message: 'Арена очищена' };
        }
        case 'heal': {
          engine.sandboxHealPlayer();
          return { ok: true, message: 'HP, щит и КД восстановлены' };
        }
        case 'help': {
          setSandboxCommandsOpen(true);
          return { ok: true, message: 'Открыт список команд' };
        }
        case 'error':
          return { ok: false, message: parsed.message };
      }
    },
    []
  );

  const startPvpBattle = useCallback((matchRoom: PvpRoomSummary, isHost: boolean) => {
    const me = isHost ? matchRoom.host : matchRoom.guest;
    const opp = isHost ? matchRoom.guest : matchRoom.host;
    if (!me || !opp) return;

    sfxRef.current.init();
    setPvpOpen(false);
    setIsSandbox(false);
    setSandboxConsoleOpen(false);
    setSelectedChar(me.character);
    setLastResult(null);
    setPhase('PLAYING');

    pvpClient.setHandlers({
      onOpponentSync: (state) => {
        engineRef.current?.applyRemoteSync(state);
      },
      onOpponentEvent: (event) => {
        engineRef.current?.applyRemoteEvent(event);
      },
      onOpponentLeft: () => {
        engineRef.current?.applyRemoteEvent({ kind: 'forfeit' });
      },
    });

    engineRef.current?.startPvpBattle({
      myCharId: me.character,
      opponentCharId: opp.character,
      opponentName: opp.name,
      isHost,
      onSyncState: (state) => pvpClient.sendGameSync(state),
      onEvent: (event) => pvpClient.sendGameEvent(event),
    });
  }, []);

  const handleOpenMenu = useCallback(() => {
    if (engineRef.current?.isPvpMode) {
      pvpClient.sendGameEvent({ kind: 'forfeit' });
      pvpClient.leaveRoom();
    }
    engineRef.current?.stop();
    setIsSandbox(false);
    setSandboxConsoleOpen(false);
    setPhase('MENU');
  }, []);

  // Keyboard & mouse combat controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (sandboxCommandsOpen) {
        if (e.code === 'Escape') {
          setSandboxCommandsOpen(false);
        }
        return;
      }

      if (phase !== 'PLAYING') return;

      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        Boolean(target?.isContentEditable);

      if (isTyping || sandboxConsoleOpen) {
        if (e.code === 'Escape' && sandboxConsoleOpen) {
          e.preventDefault();
          setSandboxConsoleOpen(false);
        }
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;

      if (isSandbox && (e.key === '/' || (e.code === 'Slash' && !e.shiftKey))) {
        e.preventDefault();
        engine.clearInputs();
        setSandboxDraftCommand('/');
        setSandboxConsoleOpen(true);
        return;
      }

      engine.setKey(e.code, true);

      if (e.code === 'Digit1') {
        engine.triggerSkill(0);
      } else if (e.code === 'Digit2' || e.code === 'KeyQ') {
        engine.triggerSkill(1);
      } else if (e.code === 'Digit3' || e.code === 'KeyE') {
        engine.triggerSkill(2);
      } else if (e.code === 'Digit4' || e.code === 'KeyR') {
        engine.triggerSkill(3);
      } else if (e.code === 'Digit5' || e.code === 'KeyF' || e.code === 'Space') {
        engine.triggerSkill(4);
      } else if (e.code === 'Digit6' || e.code === 'KeyC') {
        engine.triggerSkill(5);
      } else if (e.code === 'Digit7' || e.code === 'KeyX') {
        engine.triggerSkill(6);
      } else if (e.code === 'Digit8' || e.code === 'KeyZ') {
        engine.triggerSkill(7);
      } else if (e.code === 'Escape') {
        handleOpenMenu();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.setKey(e.code, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, isSandbox, sandboxConsoleOpen, sandboxCommandsOpen, handleOpenMenu]);

  const handleSaveNickname = useCallback((nickname: string) => {
    setCustomNickname(nickname);
    const nextNick = getCustomNickname();
    setCustomNicknameState(nextNick);
    setUserProfile(getUserProfile());
    const snapshot = buildLocalProfileSnapshot(userProfile.id);
    saveProfileEverywhere(userProfile.id, {
      ...snapshot,
      coins,
      unlockedChars,
      customNickname: nextNick || undefined,
      updatedAt: Date.now(),
    });
  }, [userProfile.id, coins, unlockedChars]);

  const handleRedeemGiftCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const result = await redeemGiftCode(userProfile.id, rawCode, userProfile.username);
      if (!result.ok) {
        if (result.reason === 'wrong_user') {
          return { ok: false, message: 'Этот код предназначен другому игроку!' };
        }
        if (result.reason === 'already_claimed') {
          return { ok: false, message: 'Эта награда уже получена!' };
        }
        return { ok: false, message: 'Неверный код награды!' };
      }

      setCoins(result.profile.coins);
      setUnlockedChars(result.profile.unlockedChars);

      const parts: string[] = [];
      if (result.coins > 0) parts.push(`+${result.coins} 🪙`);
      if (result.units.length > 0) {
        if (result.units.includes('clockman')) {
          sfxRef.current.init();
          sfxRef.current.clockmanSfx();
        }
        parts.push(result.units.map((id) => CHARACTERS[id as CharacterId]?.name || id).join(', '));
      }
      const summary = parts.join(' · ') || 'Награда получена!';
      setGrantBanner(`🎁 Выдано от @perezC4el: ${summary}`);
      setTimeout(() => setGrantBanner(null), 6000);
      return { ok: true, message: `🎁 ${summary}` };
    },
    [userProfile.id, userProfile.username]
  );

  const handleImportProgressCode = useCallback(async (rawCode: string): Promise<boolean> => {
    const trimmed = rawCode.trim();
    if (trimmed.startsWith('GIFT1-') || trimmed.includes('grant=GIFT1-')) {
      const giftRes = await handleRedeemGiftCode(trimmed);
      return giftRes.ok;
    }

    const parsed = parseProgressCode(rawCode);
    if (!parsed) return false;

    const mergedUnlocked: Record<string, boolean> = {
      videotaper: true,
      brute: true,
      ...unlockedChars,
      ...parsed.unlockedChars,
    };
    const nextCoins = Math.max(coins, parsed.coins);
    const currentSnapshot = buildLocalProfileSnapshot(userProfile.id);
    const mergedProfile = {
      coins: nextCoins,
      unlockedChars: mergedUnlocked,
      customNickname: parsed.customNickname || currentSnapshot.customNickname,
      tvmanDamage: Math.max(currentSnapshot.tvmanDamage, parsed.tvmanDamage),
      juggernautKilledByTvman: currentSnapshot.juggernautKilledByTvman || parsed.juggernautKilledByTvman,
      tvmanAchievementUnlocked: currentSnapshot.tvmanAchievementUnlocked || parsed.tvmanAchievementUnlocked,
      titanDamage: Math.max(currentSnapshot.titanDamage, parsed.titanDamage || 0),
      juggernautKilledByTitan: currentSnapshot.juggernautKilledByTitan || Boolean(parsed.juggernautKilledByTitan),
      titanAchievementUnlocked: currentSnapshot.titanAchievementUnlocked || Boolean(parsed.titanAchievementUnlocked),
      playtimeSeconds: Math.max(currentSnapshot.playtimeSeconds || 0, parsed.playtimeSeconds || 0),
      claimedGrantIds: currentSnapshot.claimedGrantIds,
      updatedAt: Date.now(),
    };

    await saveProfileEverywhere(userProfile.id, mergedProfile, true);
    setCoins(mergedProfile.coins);
    setUnlockedChars(mergedProfile.unlockedChars);
    if (mergedProfile.customNickname) {
      setCustomNicknameState(mergedProfile.customNickname);
      setUserProfile(getUserProfile());
    }
    return true;
  }, [userProfile.id, coins, unlockedChars, handleRedeemGiftCode]);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleToggleMute = useCallback(() => {
    const isMuted = sfxRef.current.toggleMute();
    setMuted(isMuted);
  }, []);

  const handleToggleArticulatedKnees = useCallback(() => {
    setArticulatedKnees((prev) => !prev);
  }, []);

  const handleToggleOldGt4Model = useCallback(() => {
    setOldGt4Model((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('titan_arena_old_gt4', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleToggleShowFps = useCallback(() => {
    setShowFps((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('titan_arena_show_fps', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleChangeMaxFps = useCallback((fps: number) => {
    const normalized = [0, 30, 60, 120, 220].includes(fps) ? fps : 0;
    setMaxFps(normalized);
    try {
      localStorage.setItem('titan_arena_max_fps', String(normalized));
    } catch {}
  }, []);

  const getEngineFps = useCallback(() => engineRef.current?.getRenderedFps() ?? null, []);

  const handleToggleAutoAim = useCallback(() => {
    setAutoAim((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('titan_arena_auto_aim', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleToggleClockmanSkipFar = useCallback(() => {
    setClockmanSkipFar((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('titan_arena_clockman_skip_far', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleToggleLandscape = useCallback(() => {
    setForceLandscape((prev) => !prev);
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col justify-between bg-slate-950 overflow-hidden">
      <div
        id="gameStage"
        ref={stageRef}
        className={`relative w-full h-full overflow-hidden ${forceLandscape ? 'force-landscape' : ''}`}
      >
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => {
            if (phase === 'PLAYING' && !autoAim) {
              engineRef.current?.setMouseScreenPosition(e.clientX, e.clientY);
            }
          }}
          onMouseDown={(e) => {
            if (phase !== 'PLAYING' || sandboxConsoleOpen || sandboxCommandsOpen) return;
            if (!autoAim) {
              engineRef.current?.setMouseScreenPosition(e.clientX, e.clientY);
            }
            if (e.button === 0) {
              engineRef.current?.triggerSkill(0);
            } else if (e.button === 2) {
              engineRef.current?.triggerSkill(1);
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={`block w-full h-full ${autoAim ? 'cursor-default' : 'cursor-crosshair'} ${
            phase === 'PLAYING' &&
            ((hud.clockmanTimeStopRemaining ?? 0) > 0 || Boolean(hud.sandboxTimeStopped))
              ? 'grayscale contrast-105'
              : ''
          }`}
        />

        <TopHud
          hud={hud}
          coins={coins}
          muted={muted}
          forceLandscape={forceLandscape}
          onOpenMenu={handleOpenMenu}
          onOpenSettings={handleOpenSettings}
          onToggleLandscape={handleToggleLandscape}
          onToggleMute={handleToggleMute}
        />

        {phase === 'PLAYING' && isSandbox && (
          <SandboxConsole
            isOpen={sandboxConsoleOpen}
            forceLandscape={forceLandscape}
            timeStopped={Boolean(hud.sandboxTimeStopped)}
            draftCommand={sandboxDraftCommand}
            onDraftChange={setSandboxDraftCommand}
            onToggleOpen={() => {
              setSandboxConsoleOpen((prev) => {
                const next = !prev;
                if (next) engineRef.current?.clearInputs();
                return next;
              });
            }}
            onClose={() => setSandboxConsoleOpen(false)}
            onOpenHelp={() => {
              engineRef.current?.clearInputs();
              setSandboxCommandsOpen(true);
            }}
            onRunCommand={handleRunSandboxCommand}
          />
        )}

        <BottomHud
          charId={activeChar}
          hud={hud}
          forceLandscape={forceLandscape}
          onJoystickMove={(x, y) => engineRef.current?.setJoystick(x, y)}
          onTriggerSkill={(slot) => engineRef.current?.triggerSkill(slot, true)}
        />
      </div>

      {showFps && (
        <FpsCounter
          phase={phase}
          forceLandscape={forceLandscape}
          maxFps={maxFps}
          getEngineFps={getEngineFps}
        />
      )}

      <SelectionModal
        phase={phase}
        selectedChar={selectedChar}
        selectedEnemy={selectedEnemy}
        forceLandscape={forceLandscape}
        lastResult={lastResult}
        coins={coins}
        userProfile={userProfile}
        oldGt4Model={oldGt4Model}
        articulatedKnees={articulatedKnees}
        maxFps={maxFps}
        playtimeSeconds={playtimeSeconds}
        unlockedChars={unlockedChars}
        onSelectCharAndPlay={(charId) => startBattle(charId, selectedEnemy)}
        onSelectEnemy={(enemyId) => {
          setSelectedEnemy(enemyId);
          setHud(buildInitialHud(selectedChar, enemyId));
        }}
        onStartBattle={() => startBattle(selectedChar, selectedEnemy)}
        onToggleLandscape={handleToggleLandscape}
        onUnlockChar={handleUnlockChar}
        onOpenSecretCode={() => setSecretCodeModalOpen(true)}
        onOpenAchievements={() => setAchievementsOpen(true)}
        onOpenSettings={handleOpenSettings}
        onOpenPvp={() => setPvpOpen(true)}
        onOpenSandbox={startSandbox}
        onOpenSandboxCommands={() => setSandboxCommandsOpen(true)}
      />

      <SandboxCommandsModal
        isOpen={sandboxCommandsOpen}
        onClose={() => setSandboxCommandsOpen(false)}
        onSelectCommand={
          phase === 'PLAYING' && isSandbox
            ? (cmd) => {
                engineRef.current?.clearInputs();
                setSandboxDraftCommand(cmd);
                setSandboxConsoleOpen(true);
              }
            : undefined
        }
      />

      <SecretCodeModal
        isOpen={secretCodeModalOpen}
        onClose={() => setSecretCodeModalOpen(false)}
        onAddCoins={handleAddBonusCoins}
        onRedeemGiftCode={handleRedeemGiftCode}
      />

      <AchievementsModal
        isOpen={achievementsOpen}
        userId={userProfile.id}
        onClose={() => setAchievementsOpen(false)}
      />

      <ResultModal
        phase={phase}
        selectedChar={selectedChar}
        selectedEnemy={selectedEnemy}
        lastResult={lastResult}
        coins={coins}
        onRestart={() => {
          if (lastResult?.pvpOpponentName) {
            engineRef.current?.stop();
            setPhase('MENU');
            setPvpOpen(true);
          } else {
            startBattle(selectedChar, selectedEnemy);
          }
        }}
        onGoToMenu={() => {
          if (lastResult?.pvpOpponentName) {
            pvpClient.leaveRoom();
          }
          engineRef.current?.stop();
          setPhase('MENU');
        }}
      />

      <PvpModal
        isOpen={pvpOpen}
        userProfile={userProfile}
        selectedChar={selectedChar}
        unlockedChars={unlockedChars}
        onClose={() => setPvpOpen(false)}
        onStartPvpMatch={startPvpBattle}
        onSelectChar={(charId) => {
          if (unlockedChars[charId]) {
            setSelectedChar(charId);
          }
        }}
      />

      <SettingsModal
        isOpen={settingsOpen}
        muted={muted}
        articulatedKnees={articulatedKnees}
        oldGt4Model={oldGt4Model}
        showFps={showFps}
        maxFps={maxFps}
        autoAim={autoAim}
        clockmanSkipFar={clockmanSkipFar}
        currentNickname={customNickname || userProfile.displayName}
        userId={userProfile.id}
        isTelegram={userProfile.isTelegram}
        cloudAvailable={userProfile.cloudAvailable}
        onClose={() => setSettingsOpen(false)}
        onToggleMute={handleToggleMute}
        onToggleArticulatedKnees={handleToggleArticulatedKnees}
        onToggleOldGt4Model={handleToggleOldGt4Model}
        onToggleShowFps={handleToggleShowFps}
        onChangeMaxFps={handleChangeMaxFps}
        onToggleAutoAim={handleToggleAutoAim}
        onToggleClockmanSkipFar={handleToggleClockmanSkipFar}
        onSaveNickname={handleSaveNickname}
        onImportProgressCode={handleImportProgressCode}
      />

      {grantBanner && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-emerald-950/95 border-2 border-emerald-400 text-emerald-200 font-display text-xs sm:text-sm shadow-[4px_4px_0px_#020617] clip-chamfer-sm max-w-[92vw] text-center">
          {grantBanner}
        </div>
      )}
    </div>
  );
}
