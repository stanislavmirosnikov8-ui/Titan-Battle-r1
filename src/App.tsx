import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { SoundFX } from './audio/soundFx';
import {
  auth,
  clearRemoteFloorCache,
  isVerifiedAdminUser,
  loadAdminServerBackupFromFirestore,
  saveAdminServerBackupToFirestore,
  saveFirestoreProfile,
  signInWithGoogle,
  signOutGoogle,
  syncRestoredSnapshotsToFirestore,
} from './firebase';
import { ArenaEngine } from './canvas/arenaEngine';
import { BottomHud } from './components/BottomHud';
import { SelectionModal } from './components/SelectionModal';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { PvpModal } from './components/PvpModal';
import { CoopModal } from './components/CoopModal';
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
  CoopRoomSummary,
  EnemyId,
  GamePhase,
  HudSnapshot,
  PvpRoomSummary,
} from './types/game';
import { pvpClient } from './network/pvpClient';
import { coopClient } from './network/coopClient';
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
  apiUrl,
  saveAllCloudsNow,
  getProfileFingerprint,
  isMeaningfulProfile,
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
  addSpeakermanDamage,
  addScientistKilledByTitan,
  addScientistKilledByTvman,
  addGman4KilledAny,
  isInjuredSpeakermanAchievementUnlocked,
  unlockInjuredSpeakermanAchievement,
  addScientistKilledAny,
  addSkullKilledAny,
  isMafiaAchievementUnlocked,
  unlockMafiaAchievement,
  SaveAllCloudsResult,
  UserProfile,
} from './utils/userProfile';

const MANUAL_SAVE_COOLDOWN_SECONDS = 30;
const MANUAL_SAVE_STORAGE_KEY = 'titan_arena_last_manual_save_ms';
const FIRESTORE_AUTO_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes (only if dirty)
const FIRESTORE_MIN_AUTO_GAP_MS = 60 * 1000; // at most 1 auto-write per 60s
const FIRESTORE_DEBOUNCE_MS = 15 * 1000; // coalesce bursts into 1 write

function readRemainingManualCooldown(): number {
  try {
    const raw = localStorage.getItem(MANUAL_SAVE_STORAGE_KEY);
    if (!raw) return 0;
    const lastMs = parseInt(raw, 10);
    if (!Number.isFinite(lastMs)) return 0;
    const elapsedSec = (Date.now() - lastMs) / 1000;
    const rem = Math.ceil(MANUAL_SAVE_COOLDOWN_SECONDS - elapsedSec);
    return rem > 0 ? Math.min(MANUAL_SAVE_COOLDOWN_SECONDS, rem) : 0;
  } catch {
    return 0;
  }
}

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
  const [pvpRoundNotice, setPvpRoundNotice] = useState<{ kind: 'win' | 'loss' | 'info'; text: string } | null>(null);
  const pvpReturnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [coopOpen, setCoopOpen] = useState(false);
  const [coopRoom, setCoopRoom] = useState<CoopRoomSummary | null>(null);
  const [coopMyId, setCoopMyId] = useState('');
  const [coopError, setCoopError] = useState('');
  const [coopNotice, setCoopNotice] = useState<string | null>(null);
  const [coopLoading, setCoopLoading] = useState(false);
  const lastCoopMatchKeyRef = useRef<string>('');
  const phaseRef = useRef<GamePhase>('MENU');
  const [secretCodeModalOpen, setSecretCodeModalOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);
  const [sandboxChar, setSandboxChar] = useState<CharacterId>('videotaper');
  const [sandboxConsoleOpen, setSandboxConsoleOpen] = useState(false);
  const [sandboxCommandsOpen, setSandboxCommandsOpen] = useState(false);
  const [sandboxDraftCommand, setSandboxDraftCommand] = useState('');
  const [lastResult, setLastResult] = useState<BattleResult | null>(null);
  const [grantBanner, setGrantBanner] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [firebaseQuotaExceeded, setFirebaseQuotaExceeded] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastCloudSaveAt, setLastCloudSaveAt] = useState<number | null>(null);
  const [manualSaveCooldown, setManualSaveCooldown] = useState<number>(() => readRemainingManualCooldown());
  const [manualSaving, setManualSaving] = useState(false);
  const lastSyncRef = useRef<number>(0);
  const hasInitialSyncCompletedRef = useRef(false);
  const lastFirestoreFingerprintRef = useRef<string>('');
  const lastFirestoreWriteAtRef = useRef<number>(0);
  const firestoreDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firebaseUserRef = useRef<User | null>(auth.currentUser);
  const unlockedCharsRef = useRef(unlockedChars);
  const [hud, setHud] = useState<HudSnapshot>(() => buildInitialHud('videotaper', 'gman4'));

  const activeChar: CharacterId = isSandbox ? sandboxChar : selectedChar;

  useEffect(() => {
    unlockedCharsRef.current = unlockedChars;
  }, [unlockedChars]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    firebaseUserRef.current = firebaseUser;
  }, [firebaseUser]);

  // Subscribe to Firebase Authentication state once
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setFirebaseUser(nextUser);
      firebaseUserRef.current = nextUser;
      setFirebaseAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Tick down the 30-second cooldown for the manual "Сохранить всё" button only while active
  useEffect(() => {
    if (manualSaveCooldown <= 0) return;
    const timer = setTimeout(() => {
      setManualSaveCooldown(readRemainingManualCooldown());
    }, 1000);
    return () => clearTimeout(timer);
  }, [manualSaveCooldown]);

  // Quota-safe Firestore flush: skips if unauthenticated, not initialized, unchanged (fingerprint match), or empty
  const flushFirestoreIfDirty = useCallback(
    async (minGapMs: number = FIRESTORE_MIN_AUTO_GAP_MS): Promise<boolean> => {
      const fbUser = firebaseUserRef.current;
      if (!fbUser || !fbUser.emailVerified || !hasInitialSyncCompletedRef.current) {
        return false;
      }
      const now = Date.now();
      if (minGapMs > 0 && now - lastFirestoreWriteAtRef.current < minGapMs) {
        return false;
      }
      const snapshot = buildLocalProfileSnapshot(userProfile.id);
      if (!isMeaningfulProfile(snapshot)) {
        return false;
      }
      const fp = getProfileFingerprint(snapshot, 60);
      if (fp === lastFirestoreFingerprintRef.current) {
        setHasUnsavedChanges(false);
        return false;
      }
      lastFirestoreWriteAtRef.current = now;
      const res = await saveFirestoreProfile(fbUser.uid, userProfile.id, {
        coins: snapshot.coins,
        unlockedChars: snapshot.unlockedChars,
        customNickname: snapshot.customNickname,
        tvmanDamage: snapshot.tvmanDamage,
        juggernautKilledByTvman: snapshot.juggernautKilledByTvman,
        tvmanAchievementUnlocked: snapshot.tvmanAchievementUnlocked,
        titanDamage: snapshot.titanDamage,
        juggernautKilledByTitan: snapshot.juggernautKilledByTitan,
        titanAchievementUnlocked: snapshot.titanAchievementUnlocked,
        speakermanDamage: snapshot.speakermanDamage || 0,
        scientistKilledByTitan: snapshot.scientistKilledByTitan || 0,
        scientistKilledByTvman: snapshot.scientistKilledByTvman || 0,
        gman4KilledAny: snapshot.gman4KilledAny || 0,
        speakermanAchievementUnlocked: Boolean(snapshot.speakermanAchievementUnlocked),
        scientistKilledAny: snapshot.scientistKilledAny || 0,
        skullKilledAny: snapshot.skullKilledAny || 0,
        mafiaAchievementUnlocked: Boolean(snapshot.mafiaAchievementUnlocked),
        playtimeSeconds: snapshot.playtimeSeconds || 0,
        claimedGrantIds: snapshot.claimedGrantIds || [],
      });
      if (res.ok) {
        lastFirestoreFingerprintRef.current = fp;
        setHasUnsavedChanges(false);
        setLastCloudSaveAt(Date.now());
        setFirebaseQuotaExceeded(false);
        return true;
      }
      if (res.quotaExceeded) {
        setFirebaseQuotaExceeded(true);
      }
      return false;
    },
    [userProfile.id]
  );

  // Coalesce milestone changes into a single delayed Firestore write instead of writing on every action
  const scheduleFirestoreAutoSave = useCallback(() => {
    setHasUnsavedChanges(true);
    const fbUser = firebaseUserRef.current;
    if (!fbUser || !fbUser.emailVerified || !hasInitialSyncCompletedRef.current) return;
    if (firestoreDebounceRef.current) {
      clearTimeout(firestoreDebounceRef.current);
    }
    const elapsed = Date.now() - lastFirestoreWriteAtRef.current;
    const waitMs = Math.max(FIRESTORE_DEBOUNCE_MS, FIRESTORE_MIN_AUTO_GAP_MS - elapsed);
    firestoreDebounceRef.current = setTimeout(() => {
      firestoreDebounceRef.current = null;
      void flushFirestoreIfDirty(FIRESTORE_MIN_AUTO_GAP_MS);
    }, waitMs);
  }, [flushFirestoreIfDirty]);

  useEffect(() => {
    return () => {
      if (firestoreDebounceRef.current) {
        clearTimeout(firestoreDebounceRef.current);
      }
    };
  }, []);

  // Periodic background flush every 5 minutes — performs 0 writes if nothing changed
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void flushFirestoreIfDirty(FIRESTORE_MIN_AUTO_GAP_MS);
    }, FIRESTORE_AUTO_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushFirestoreIfDirty(90_000);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [flushFirestoreIfDirty]);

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
      setHasUnsavedChanges(true);
      return next;
    });
  }, [userProfile.id, unlockedChars]);

  useEffect(() => {
    awardVictoryCoinRef.current = awardVictoryCoin;
  }, [awardVictoryCoin]);

  const handleUnlockChar = useCallback((charId: CharacterId) => {
    const charDef = CHARACTERS[charId];
    if (!charDef || unlockedChars[charId]) return;
    if (charId === 'injured_speakerman' && !isInjuredSpeakermanAchievementUnlocked(userProfile.id)) return;
    if (charId === 'mafia' && !isMafiaAchievementUnlocked(userProfile.id, Boolean(unlockedChars['executioner']))) return;
    const price = charDef.coinPrice ?? 0;
    if (coins >= price) {
      if (charId === 'clockman') {
        sfxRef.current.init();
        sfxRef.current.clockmanSfx();
      }
      const willUnlockMafia =
        !unlockedChars.mafia &&
        (charId === 'mafia' ||
          (charId === 'executioner' && isMafiaAchievementUnlocked(userProfile.id, true)));
      if (willUnlockMafia) {
        unlockMafiaAchievement(userProfile.id);
      }
      setCoins((prev) => {
        const next = Math.max(0, prev - price);
        setUnlockedChars((prevUnlocked) => {
          const nextUnlocked = { ...prevUnlocked, [charId]: true };
          let mafiaAchieved = Boolean(prevUnlocked.mafia);
          if (
            charId === 'mafia' ||
            (charId === 'executioner' && isMafiaAchievementUnlocked(userProfile.id, true))
          ) {
            nextUnlocked.mafia = true;
            mafiaAchieved = true;
          }
          const snapshot = buildLocalProfileSnapshot(userProfile.id);
          saveProfileEverywhere(userProfile.id, {
            ...snapshot,
            coins: next,
            unlockedChars: nextUnlocked,
            mafiaAchievementUnlocked: Boolean(snapshot.mafiaAchievementUnlocked) || mafiaAchieved,
            updatedAt: Date.now(),
          });
          scheduleFirestoreAutoSave();
          return nextUnlocked;
        });
        return next;
      });
      if (willUnlockMafia) {
        setGrantBanner('🏆 Достижение «The Mafia» выполнено! Semi-Titan Mafia разблокирован!');
        setTimeout(() => setGrantBanner(null), 6500);
      }
    }
  }, [coins, userProfile.id, unlockedChars, scheduleFirestoreAutoSave]);

  const handleSkipInjuredSpeakermanQuest = useCallback(() => {
    const skipCost = 15000;
    if (isInjuredSpeakermanAchievementUnlocked(userProfile.id)) return;
    if (coins < skipCost) return;
    unlockInjuredSpeakermanAchievement(userProfile.id);
    setCoins((prev) => {
      const next = Math.max(0, prev - skipCost);
      const snapshot = buildLocalProfileSnapshot(userProfile.id);
      saveProfileEverywhere(userProfile.id, {
        ...snapshot,
        coins: next,
        unlockedChars,
        speakermanAchievementUnlocked: true,
        updatedAt: Date.now(),
      });
      scheduleFirestoreAutoSave();
      return next;
    });
    setGrantBanner('✅ Квест «Перегруженный Спикер» пропущен! Можно купить за 17500 🪙');
    setTimeout(() => setGrantBanner(null), 5500);
  }, [coins, userProfile.id, unlockedChars, scheduleFirestoreAutoSave]);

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
      scheduleFirestoreAutoSave();
      return next;
    });
  }, [userProfile.id, unlockedChars, scheduleFirestoreAutoSave]);

  // Synchronize profile (localStorage + Telegram Cloud + server + Firestore if signed in) and apply one-time recovery/grants
  const runProfileSync = useCallback((force: boolean = false) => {
    const now = Date.now();
    if (!force && now - lastSyncRef.current < 4000) return;
    lastSyncRef.current = now;
    const fbUid = firebaseUserRef.current?.emailVerified ? firebaseUserRef.current.uid : null;
    syncFullProfile(userProfile.id, userProfile.username, fbUid).then((synced) => {
      hasInitialSyncCompletedRef.current = true;
      setCoins(synced.coins);
      setPlaytimeSeconds(synced.playtimeSeconds || 0);
      setUnlockedChars(synced.unlockedChars);
      if (synced.firestoreSynced) {
        lastFirestoreFingerprintRef.current = getProfileFingerprint(synced, 60);
        lastFirestoreWriteAtRef.current = Date.now();
        setHasUnsavedChanges(false);
        setLastCloudSaveAt(Date.now());
      }
      if (synced.quotaExceeded) {
        setFirebaseQuotaExceeded(true);
      }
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
          const isRestore = (synced.claimedGrant.ids ?? []).some((id) => id.startsWith('restore_'));
          setGrantBanner(
            isRestore
              ? `♻️ Прогресс восстановлен: ${parts.join(' · ')}`
              : `🎁 Выдано от @perezC4el: ${parts.join(' · ')}`
          );
          setTimeout(() => setGrantBanner(null), 7000);
        }
      }
    });
  }, [userProfile.id, userProfile.username]);

  // Run one-time sync when auth state resolves or user signs into Google
  useEffect(() => {
    if (!firebaseAuthReady) return;
    runProfileSync(true);
  }, [firebaseAuthReady, firebaseUser?.uid, runProfileSync]);

  // Track active in-game playtime locally every second; NEVER write to clouds before initial sync completes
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
            scheduleFirestoreAutoSave();
            return updated;
          });
          setGrantBanner('⏳ 1 час в игре! Titan Clock Man разблокирован!');
          setTimeout(() => setGrantBanner(null), 6500);
        } else if (next % 120 === 0 && hasInitialSyncCompletedRef.current) {
          // Only sync playtime to TG/server every 2 minutes (and NEVER spam Firestore here)
          const snapshot = buildLocalProfileSnapshot(userProfile.id);
          if (isMeaningfulProfile(snapshot)) {
            saveProfileEverywhere(userProfile.id, {
              ...snapshot,
              playtimeSeconds: next,
              updatedAt: Date.now(),
            });
            setHasUnsavedChanges(true);
          }
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [userProfile.id, scheduleFirestoreAutoSave]);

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
        if (result.pvpOpponentName) {
          if (pvpReturnTimerRef.current !== null) {
            clearTimeout(pvpReturnTimerRef.current);
          }
          const activeRoom = pvpClient.getRoom();
          const hasBothPlayers = Boolean(activeRoom?.guest);
          const notice: { kind: 'win' | 'loss' | 'info'; text: string } = !activeRoom
            ? { kind: 'info', text: 'Хост покинул комнату' }
            : !hasBothPlayers
              ? { kind: 'info', text: 'Соперник покинул бой' }
              : result.outcome === 'VICTORY'
                ? { kind: 'win', text: '🏆 Вы победили в раунде! Выберите персонажей для следующего боя.' }
                : { kind: 'loss', text: '💀 Вы проиграли раунд! Выберите персонажей для следующего боя.' };

          pvpReturnTimerRef.current = setTimeout(() => {
            pvpReturnTimerRef.current = null;
            engineRef.current?.stop();
            setLastResult(null);
            setPvpRoundNotice(notice);
            setPhase('MENU');
            setPvpOpen(true);
          }, 650);
          return;
        }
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
        if (!result.pvpOpponentName) {
          let speakerQuestChanged = false;
          const wasSpeakerUnlocked = isInjuredSpeakermanAchievementUnlocked(userProfile.id);
          if (result.charId === 'titan' && result.enemyId === 'scientist' && result.outcome === 'VICTORY') {
            addScientistKilledByTitan(userProfile.id, 1);
            speakerQuestChanged = true;
          }
          if (result.charId === 'tvman' && result.enemyId === 'scientist' && result.outcome === 'VICTORY') {
            addScientistKilledByTvman(userProfile.id, 1);
            speakerQuestChanged = true;
          }
          if (result.enemyId === 'gman4' && result.outcome === 'VICTORY') {
            addGman4KilledAny(userProfile.id, 1);
            speakerQuestChanged = true;
          }
          if (result.charId === 'speakerman' && result.damageDealt > 0) {
            addSpeakermanDamage(userProfile.id, result.damageDealt);
            speakerQuestChanged = true;
          }
          if (speakerQuestChanged) {
            if (isInjuredSpeakermanAchievementUnlocked(userProfile.id)) {
              unlockInjuredSpeakermanAchievement(userProfile.id);
              if (!wasSpeakerUnlocked) {
                setGrantBanner('🏆 Достижение «Перегруженный Спикер» выполнено! Доступен за 17500 🪙');
                setTimeout(() => setGrantBanner(null), 6500);
              }
            }
            const updatedSnapshot = buildLocalProfileSnapshot(userProfile.id);
            saveProfileEverywhere(userProfile.id, {
              ...updatedSnapshot,
              updatedAt: Date.now(),
            });
            setHasUnsavedChanges(true);
          }

          // "The Mafia" achievement: Executioner owned + Scientist x2 + Skull x5 (any character)
          if (result.outcome === 'VICTORY' && (result.enemyId === 'scientist' || result.enemyId === 'skull')) {
            const currentUnlocked = loadUnlockedChars(userProfile.id);
            const hasExec = Boolean(currentUnlocked.executioner);
            const wasMafiaUnlocked = isMafiaAchievementUnlocked(userProfile.id, hasExec) && Boolean(currentUnlocked.mafia);
            if (result.enemyId === 'scientist') {
              addScientistKilledAny(userProfile.id, 1);
            } else if (result.enemyId === 'skull') {
              addSkullKilledAny(userProfile.id, 1);
            }
            const nowMafiaUnlocked = isMafiaAchievementUnlocked(userProfile.id, hasExec);
            if (nowMafiaUnlocked) {
              unlockMafiaAchievement(userProfile.id);
              setUnlockedChars((prev) => (prev.mafia ? prev : { ...prev, mafia: true }));
              if (!wasMafiaUnlocked) {
                setGrantBanner('🏆 Достижение «The Mafia» выполнено! Semi-Titan Mafia разблокирован!');
                setTimeout(() => setGrantBanner(null), 6500);
              }
            }
            const updatedSnapshot = buildLocalProfileSnapshot(userProfile.id);
            saveProfileEverywhere(userProfile.id, {
              ...updatedSnapshot,
              unlockedChars: nowMafiaUnlocked
                ? { ...updatedSnapshot.unlockedChars, mafia: true }
                : updatedSnapshot.unlockedChars,
              mafiaAchievementUnlocked: Boolean(updatedSnapshot.mafiaAchievementUnlocked) || nowMafiaUnlocked,
              updatedAt: Date.now(),
            });
            setHasUnsavedChanges(true);
          }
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
      if (pvpReturnTimerRef.current !== null) {
        clearTimeout(pvpReturnTimerRef.current);
        pvpReturnTimerRef.current = null;
      }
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
      if (coopClient.getRoom()) {
        coopClient.leaveRoom();
        setCoopRoom(null);
        setCoopMyId('');
        lastCoopMatchKeyRef.current = '';
      }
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
    if (coopClient.getRoom()) {
      coopClient.leaveRoom();
      setCoopRoom(null);
      setCoopMyId('');
      lastCoopMatchKeyRef.current = '';
    }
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

    if (pvpReturnTimerRef.current !== null) {
      clearTimeout(pvpReturnTimerRef.current);
      pvpReturnTimerRef.current = null;
    }
    sfxRef.current.init();
    setPvpRoundNotice(null);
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

  const startCoopBattle = useCallback(
    (room: CoopRoomSummary) => {
      const myId = coopClient.getMyId();
      const me = room.players.find((p) => p.id === myId) ?? room.players[0];
      if (!me) return;
      const matchKey = `${room.code}:${room.matchSeq}`;
      if (lastCoopMatchKeyRef.current === matchKey && engineRef.current?.isCoopMode && phaseRef.current === 'PLAYING') {
        return;
      }
      lastCoopMatchKeyRef.current = matchKey;

      sfxRef.current.init();
      setCoopLoading(false);
      setCoopError('');
      setCoopNotice(null);
      setCoopOpen(false);
      setPvpOpen(false);
      setIsSandbox(false);
      setSandboxConsoleOpen(false);
      setSelectedChar(me.character);
      setSelectedEnemy(room.bossId);
      setLastResult(null);
      setHud(buildInitialHud(me.character, room.bossId));
      setPhase('PLAYING');

      engineRef.current?.startCoopBattle({
        myId: me.id,
        myName: me.name,
        myCharId: me.character,
        bossId: room.bossId,
        isHost: Boolean(me.isHost),
        players: room.players,
        onPlayerSync: (state) => coopClient.sendPlayerSync(state),
        onBossSync: (state) => coopClient.sendBossSync(state),
        onEvent: (event) => coopClient.sendEvent(event),
      });
    },
    []
  );

  useEffect(() => {
    coopClient.setHandlers({
      onRoomCreated: (room, myId) => {
        setCoopRoom(room);
        setCoopMyId(myId);
        setCoopLoading(false);
        setCoopError('');
        setCoopNotice(null);
        setSelectedEnemy(room.bossId);
        lastCoopMatchKeyRef.current = '';
      },
      onRoomJoined: (room, myId) => {
        setCoopRoom(room);
        setCoopMyId(myId);
        setCoopLoading(false);
        setCoopError('');
        setCoopNotice(null);
        setSelectedEnemy(room.bossId);
        lastCoopMatchKeyRef.current = '';
      },
      onRoomUpdated: (room) => {
        setCoopRoom(room);
        setCoopMyId(coopClient.getMyId());
        setSelectedEnemy(room.bossId);
      },
      onMatchStarted: (room) => {
        setCoopRoom(room);
        setCoopMyId(coopClient.getMyId());
        startCoopBattle(room);
      },
      onLobbyReturned: (room) => {
        setCoopRoom(room);
        setCoopMyId(coopClient.getMyId());
        setSelectedEnemy(room.bossId);
        engineRef.current?.stop();
        setLastResult(null);
        setPhase('MENU');
        setCoopOpen(true);
        setCoopNotice('Хост вернул команду в лобби. Можно сменить персонажа или босса.');
      },
      onPlayerLeft: ({ playerId, playerName, newHostId, room }) => {
        setCoopRoom(room);
        const myId = coopClient.getMyId();
        setCoopMyId(myId);
        engineRef.current?.removeCoopPlayer(playerId, playerName);
        if (newHostId && newHostId === myId) {
          engineRef.current?.promoteToCoopHost();
          setCoopNotice(`${playerName} вышел. Вы стали новым хостом 👑`);
        } else if (phaseRef.current !== 'PLAYING') {
          setCoopNotice(`${playerName} покинул лобби`);
        }
      },
      onRoomClosed: (message) => {
        const wasPlayingCoop = Boolean(engineRef.current?.isCoopMode && phaseRef.current === 'PLAYING');
        setCoopRoom(null);
        setCoopMyId('');
        setCoopLoading(false);
        lastCoopMatchKeyRef.current = '';
        if (wasPlayingCoop) {
          engineRef.current?.stop();
          setLastResult(null);
          setPhase('MENU');
          setCoopOpen(true);
        }
        setCoopError(message || 'Лобби закрыто');
      },
      onKicked: (message) => {
        const wasPlayingCoop = Boolean(engineRef.current?.isCoopMode && phaseRef.current === 'PLAYING');
        setCoopRoom(null);
        setCoopMyId('');
        setCoopLoading(false);
        lastCoopMatchKeyRef.current = '';
        if (wasPlayingCoop) {
          engineRef.current?.stop();
          setLastResult(null);
          setPhase('MENU');
        }
        setCoopOpen(true);
        setCoopError(message || 'Хост исключил вас из лобби');
      },
      onPlayerSync: (fromId, state) => {
        engineRef.current?.applyCoopPlayerSync(fromId, state);
      },
      onBossSync: (state) => {
        engineRef.current?.applyCoopBossSync(state);
      },
      onGameEvent: (fromId, event) => {
        engineRef.current?.applyCoopEvent(fromId, event);
      },
      onError: (message) => {
        setCoopLoading(false);
        setCoopError(message || 'Ошибка подключения');
      },
    });
  }, [startCoopBattle]);

  const handleLeaveCoopRoom = useCallback(() => {
    coopClient.leaveRoom();
    setCoopRoom(null);
    setCoopMyId('');
    setCoopLoading(false);
    setCoopError('');
    setCoopNotice(null);
    lastCoopMatchKeyRef.current = '';
  }, []);

  const handleCreateCoopRoom = useCallback(
    (opts: { character: CharacterId; bossId: EnemyId; password?: string }) => {
      setCoopError('');
      setCoopNotice(null);
      setCoopLoading(true);
      void coopClient.createRoom({
        name: userProfile.displayName,
        character: opts.character,
        bossId: opts.bossId,
        password: opts.password,
        userId: userProfile.id,
      });
    },
    [userProfile.displayName, userProfile.id]
  );

  const handleJoinCoopRoom = useCallback(
    (opts: { code: string; character: CharacterId; password?: string }) => {
      setCoopError('');
      setCoopNotice(null);
      setCoopLoading(true);
      void coopClient.joinRoom({
        code: opts.code,
        name: userProfile.displayName,
        character: opts.character,
        password: opts.password,
        userId: userProfile.id,
      });
    },
    [userProfile.displayName, userProfile.id]
  );

  const handleOpenMenu = useCallback(() => {
    if (pvpReturnTimerRef.current !== null) {
      clearTimeout(pvpReturnTimerRef.current);
      pvpReturnTimerRef.current = null;
    }
    if (engineRef.current?.isPvpMode) {
      pvpClient.sendGameEvent({ kind: 'forfeit' });
      pvpClient.leaveRoom();
    }
    if (engineRef.current?.isCoopMode) {
      handleLeaveCoopRoom();
    }
    engineRef.current?.stop();
    setPvpRoundNotice(null);
    setIsSandbox(false);
    setSandboxConsoleOpen(false);
    setPhase('MENU');
  }, [handleLeaveCoopRoom]);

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
      } else if (e.code === 'Digit6' || e.code === 'KeyC' || e.code === 'KeyT') {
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
      speakermanDamage: Math.max(currentSnapshot.speakermanDamage || 0, parsed.speakermanDamage || 0),
      scientistKilledByTitan: Math.max(currentSnapshot.scientistKilledByTitan || 0, parsed.scientistKilledByTitan || 0),
      scientistKilledByTvman: Math.max(currentSnapshot.scientistKilledByTvman || 0, parsed.scientistKilledByTvman || 0),
      gman4KilledAny: Math.max(currentSnapshot.gman4KilledAny || 0, parsed.gman4KilledAny || 0),
      speakermanAchievementUnlocked:
        Boolean(currentSnapshot.speakermanAchievementUnlocked) || Boolean(parsed.speakermanAchievementUnlocked),
      scientistKilledAny: Math.max(currentSnapshot.scientistKilledAny || 0, parsed.scientistKilledAny || 0),
      skullKilledAny: Math.max(currentSnapshot.skullKilledAny || 0, parsed.skullKilledAny || 0),
      mafiaAchievementUnlocked:
        Boolean(currentSnapshot.mafiaAchievementUnlocked) ||
        Boolean(parsed.mafiaAchievementUnlocked) ||
        (Boolean(mergedUnlocked.executioner) &&
          Math.max(currentSnapshot.scientistKilledAny || 0, parsed.scientistKilledAny || 0) >= 2 &&
          Math.max(currentSnapshot.skullKilledAny || 0, parsed.skullKilledAny || 0) >= 5),
      playtimeSeconds: Math.max(currentSnapshot.playtimeSeconds || 0, parsed.playtimeSeconds || 0),
      claimedGrantIds: currentSnapshot.claimedGrantIds,
      updatedAt: Date.now(),
    };
    if (mergedProfile.mafiaAchievementUnlocked) {
      mergedProfile.unlockedChars.mafia = true;
      unlockMafiaAchievement(userProfile.id);
    }

    await saveProfileEverywhere(userProfile.id, mergedProfile, true);
    setCoins(mergedProfile.coins);
    setUnlockedChars(mergedProfile.unlockedChars);
    if (mergedProfile.customNickname) {
      setCustomNicknameState(mergedProfile.customNickname);
      setUserProfile(getUserProfile());
    }
    return true;
  }, [userProfile.id, coins, unlockedChars, handleRedeemGiftCode]);

  const handleUnlockAllWithCode = useCallback(
    async (rawCode: string): Promise<boolean> => {
      if (rawCode.trim() !== '772171319') return false;
      const allUnlocked: Record<string, boolean> = { ...unlockedChars };
      for (const id of Object.keys(CHARACTERS)) {
        allUnlocked[id] = true;
      }
      const nextCoins = Math.min(1_000_000_000, coins + 100_000);
      const currentSnapshot = buildLocalProfileSnapshot(userProfile.id);
      const nextProfile = {
        ...currentSnapshot,
        coins: nextCoins,
        unlockedChars: allUnlocked,
        updatedAt: Date.now(),
      };
      await saveProfileEverywhere(userProfile.id, nextProfile, true);
      setCoins(nextCoins);
      setUnlockedChars(allUnlocked);
      scheduleFirestoreAutoSave();
      setGrantBanner('🎁 Получено: +100 000 🪙 и все персонажи!');
      setTimeout(() => setGrantBanner(null), 5000);
      return true;
    },
    [userProfile.id, coins, unlockedChars, scheduleFirestoreAutoSave]
  );

  // Manual "Сохранить всё" button in Settings — strictly rate-limited to once every 30 seconds
  const handleManualSaveAll = useCallback(async (): Promise<SaveAllCloudsResult | null> => {
    const rem = readRemainingManualCooldown();
    if (rem > 0) {
      setManualSaveCooldown(rem);
      return null;
    }
    if (manualSaving) return null;
    setManualSaving(true);
    try {
      const now = Date.now();
      try {
        localStorage.setItem(MANUAL_SAVE_STORAGE_KEY, String(now));
      } catch {}
      setManualSaveCooldown(MANUAL_SAVE_COOLDOWN_SECONDS);

      const snapshot = buildLocalProfileSnapshot(userProfile.id);
      const mergedSnapshot = {
        ...snapshot,
        coins,
        unlockedChars: { videotaper: true, brute: true, ...unlockedChars },
        playtimeSeconds: Math.max(snapshot.playtimeSeconds || 0, playtimeSeconds),
        updatedAt: now,
      };
      const fbUid = firebaseUserRef.current?.emailVerified ? firebaseUserRef.current.uid : null;
      const result = await saveAllCloudsNow(userProfile.id, mergedSnapshot, fbUid);
      if (result.firestoreSaved) {
        lastFirestoreFingerprintRef.current = getProfileFingerprint(mergedSnapshot, 60);
        lastFirestoreWriteAtRef.current = now;
        setHasUnsavedChanges(false);
        setFirebaseQuotaExceeded(false);
      } else if (!fbUid && (result.telegramSaved || result.serverSaved)) {
        setHasUnsavedChanges(false);
      }
      if (result.quotaExceeded) {
        setFirebaseQuotaExceeded(true);
      }
      setLastCloudSaveAt(now);
      return result;
    } finally {
      setManualSaving(false);
    }
  }, [manualSaving, userProfile.id, coins, unlockedChars, playtimeSeconds]);

  const handleGoogleSignIn = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      await signInWithGoogle();
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { ok: false, error: 'Вход отменён.' };
      }
      if (code === 'auth/popup-blocked') {
        return { ok: false, error: 'Всплывающее окно заблокировано браузером.' };
      }
      return {
        ok: false,
        error: 'Не удалось войти через Google (встроенный браузер Telegram может блокировать вход — откройте в обычном браузере).',
      };
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    const prevUid = firebaseUserRef.current?.uid;
    await signOutGoogle();
    clearRemoteFloorCache(prevUid);
    lastFirestoreFingerprintRef.current = '';
  }, []);

  const adminAutoSyncedUidRef = useRef<string>('');
  const lastAdminBackupAtRef = useRef<number>(0);

  const handleAdminSyncRestored = useCallback(async () => {
    const res = await syncRestoredSnapshotsToFirestore();
    if (res.quotaExceeded) {
      setFirebaseQuotaExceeded(true);
    }
    return res;
  }, []);

  const handleAdminBackupServer = useCallback(async (isAuto: boolean = false): Promise<{
    ok: boolean;
    skipped?: boolean;
    playerCount?: number;
    pendingGrantCount?: number;
    errorMessage?: string;
  }> => {
    const user = firebaseUserRef.current;
    if (!isVerifiedAdminUser(user) || !user) {
      return { ok: false, errorMessage: 'Доступно только администратору.' };
    }
    const now = Date.now();
    if (!isAuto && now - lastAdminBackupAtRef.current < 30_000) {
      const waitSec = Math.ceil((30_000 - (now - lastAdminBackupAtRef.current)) / 1000);
      return { ok: false, errorMessage: `Подождите ${waitSec}с перед следующим бэкапом.` };
    }
    try {
      const idToken = await user.getIdToken();
      const resp = await fetch(apiUrl('/api/admin/server-backup'), {
        method: 'GET',
        headers: { Authorization: `Bearer ${idToken}` },
        signal: AbortSignal.timeout(8000),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.payloadJson || !data?.payloadHash) {
        return { ok: false, errorMessage: data?.error || 'Не удалось получить снимок сервера.' };
      }
      const saved = await saveAdminServerBackupToFirestore({
        payloadJson: data.payloadJson,
        payloadHash: data.payloadHash,
        playerCount: Number(data.playerCount) || 0,
        pendingGrantCount: Number(data.pendingGrantCount) || 0,
      });
      if (saved.quotaExceeded) {
        setFirebaseQuotaExceeded(true);
      }
      if (!saved.ok) {
        return { ok: false, errorMessage: saved.errorMessage || 'Ошибка записи в Firestore.' };
      }
      if (!saved.skipped) {
        lastAdminBackupAtRef.current = Date.now();
      }
      return {
        ok: true,
        skipped: saved.skipped,
        playerCount: Number(data.playerCount) || 0,
        pendingGrantCount: Number(data.pendingGrantCount) || 0,
      };
    } catch {
      return { ok: false, errorMessage: 'Сервер недоступен для чтения снимка.' };
    }
  }, []);

  const handleAdminRestoreServer = useCallback(async (): Promise<{
    ok: boolean;
    empty?: boolean;
    addedPlayers?: number;
    updatedPlayers?: number;
    addedGrants?: number;
    totalPlayers?: number;
    totalPendingGrants?: number;
    errorMessage?: string;
  }> => {
    const user = firebaseUserRef.current;
    if (!isVerifiedAdminUser(user) || !user) {
      return { ok: false, errorMessage: 'Доступно только администратору.' };
    }
    const loaded = await loadAdminServerBackupFromFirestore();
    if (loaded.quotaExceeded) {
      setFirebaseQuotaExceeded(true);
    }
    if (loaded.status === 'empty') {
      return { ok: true, empty: true };
    }
    if (loaded.status !== 'ok' || !loaded.backup) {
      return { ok: false, errorMessage: loaded.errorMessage || 'Не удалось загрузить бэкап.' };
    }
    try {
      const idToken = await user.getIdToken();
      const resp = await fetch(apiUrl('/api/admin/server-restore'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ payloadJson: loaded.backup.payloadJson }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.ok) {
        return { ok: false, errorMessage: data?.error || 'Не удалось применить бэкап на сервере.' };
      }
      return {
        ok: true,
        addedPlayers: Number(data.addedPlayers) || 0,
        updatedPlayers: Number(data.updatedPlayers) || 0,
        addedGrants: Number(data.addedGrants) || 0,
        totalPlayers: Number(data.totalPlayers) || 0,
        totalPendingGrants: Number(data.totalPendingGrants) || 0,
      };
    } catch {
      return { ok: false, errorMessage: 'Сервер недоступен для восстановления.' };
    }
  }, []);

  // Admin-only quota-safe lifecycle: 1-read auto-restore on sign-in + 10-min hash-checked 1-write backup
  useEffect(() => {
    if (!firebaseAuthReady || !isVerifiedAdminUser(firebaseUser) || !firebaseUser) {
      return;
    }
    let cancelled = false;
    if (adminAutoSyncedUidRef.current !== firebaseUser.uid) {
      adminAutoSyncedUidRef.current = firebaseUser.uid;
      void (async () => {
        const res = await handleAdminRestoreServer();
        if (cancelled) return;
        if (res.ok && res.empty) {
          await handleAdminBackupServer(true);
          return;
        }
        if (res.ok && ((res.addedPlayers || 0) > 0 || (res.updatedPlayers || 0) > 0 || (res.addedGrants || 0) > 0)) {
          const parts: string[] = [];
          if ((res.addedPlayers || 0) > 0) parts.push(`+${res.addedPlayers} игр.`);
          if ((res.updatedPlayers || 0) > 0) parts.push(`обн. ${res.updatedPlayers} игр.`);
          if ((res.addedGrants || 0) > 0) parts.push(`+${res.addedGrants} /give`);
          setGrantBanner(`♻️ База бота восстановлена из облака (${parts.join(', ')})`);
          setTimeout(() => setGrantBanner(null), 6000);
        }
      })();
    }

    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void handleAdminBackupServer(true);
    }, 10 * 60 * 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [firebaseAuthReady, firebaseUser, handleAdminRestoreServer, handleAdminBackupServer]);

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
        onSkipInjuredSpeakermanQuest={handleSkipInjuredSpeakermanQuest}
        onOpenSecretCode={() => setSecretCodeModalOpen(true)}
        onOpenAchievements={() => setAchievementsOpen(true)}
        onOpenSettings={handleOpenSettings}
        onOpenCoop={() => {
          setCoopError('');
          setCoopOpen(true);
        }}
        onOpenPvp={() => {
          if (coopClient.getRoom()) {
            handleLeaveCoopRoom();
          }
          setPvpOpen(true);
        }}
        onOpenSandbox={startSandbox}
        onOpenSandboxCommands={() => setSandboxCommandsOpen(true)}
      />

      {phase === 'MENU' && coopRoom && !coopOpen && (
        <button
          type="button"
          onClick={() => setCoopOpen(true)}
          className="fixed bottom-3 right-3 z-40 arcade-btn clip-chamfer-sm px-3 py-2 bg-cyan-950/95 hover:bg-cyan-900 border-2 border-cyan-400 text-cyan-200 font-display text-xs font-bold shadow-[4px_4px_0px_#020617] cursor-pointer flex items-center gap-2"
        >
          <span className="w-2 h-2 bg-emerald-400 animate-pulse" />
          <span>ЛОББИ {coopRoom.code} ({coopRoom.players.length}/{coopRoom.maxPlayers})</span>
        </button>
      )}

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
        coins={coins}
        unlockedChars={unlockedChars}
        onSkipInjuredSpeakermanQuest={handleSkipInjuredSpeakermanQuest}
        onClose={() => setAchievementsOpen(false)}
      />

      <ResultModal
        phase={phase}
        selectedChar={selectedChar}
        selectedEnemy={selectedEnemy}
        lastResult={lastResult}
        coins={coins}
        coopRoom={coopRoom}
        coopMyId={coopMyId}
        onCoopRematch={() => {
          coopClient.sendPostChoice('rematch');
        }}
        onCoopReturnLobby={() => {
          const isHost = Boolean(
            coopRoom && coopRoom.players.some((p) => p.id === coopMyId && p.isHost)
          );
          if (isHost) {
            coopClient.returnToLobby();
          } else {
            coopClient.sendPostChoice('change');
            setCoopOpen(true);
          }
        }}
        onRestart={() => {
          if (lastResult?.pvpOpponentName) {
            engineRef.current?.stop();
            setPhase('MENU');
            setPvpOpen(true);
          } else if (lastResult?.isCoop && coopRoom) {
            coopClient.sendPostChoice('rematch');
          } else {
            startBattle(selectedChar, selectedEnemy);
          }
        }}
        onGoToMenu={() => {
          if (lastResult?.pvpOpponentName) {
            pvpClient.leaveRoom();
          }
          if (lastResult?.isCoop || coopClient.getRoom()) {
            handleLeaveCoopRoom();
          }
          engineRef.current?.stop();
          setPhase('MENU');
        }}
      />

      <CoopModal
        isOpen={coopOpen}
        room={coopRoom}
        myId={coopMyId}
        errorMsg={coopError}
        noticeMsg={coopNotice}
        loading={coopLoading}
        userProfile={userProfile}
        selectedChar={selectedChar}
        selectedEnemy={selectedEnemy}
        oldGt4Model={oldGt4Model}
        unlockedChars={unlockedChars}
        onClearError={() => setCoopError('')}
        onClearNotice={() => setCoopNotice(null)}
        onClose={() => {
          setCoopOpen(false);
          setCoopError('');
        }}
        onCreateRoom={handleCreateCoopRoom}
        onJoinRoom={handleJoinCoopRoom}
        onSelectChar={(charId) => {
          if (unlockedChars[charId]) {
            setSelectedChar(charId);
            if (coopClient.getRoom()) {
              coopClient.changeCharacter(charId);
            }
          }
        }}
        onSelectBoss={(bossId) => {
          setSelectedEnemy(bossId);
          setHud(buildInitialHud(selectedChar, bossId));
          if (coopClient.getRoom() && coopClient.isRoomHost()) {
            coopClient.changeBoss(bossId);
          }
        }}
        onKickPlayer={(targetId) => coopClient.kickPlayer(targetId)}
        onStartMatch={() => coopClient.startMatch()}
        onLeaveRoom={() => {
          handleLeaveCoopRoom();
          if (phase === 'VICTORY' || phase === 'DEFEAT') {
            engineRef.current?.stop();
            setLastResult(null);
            setPhase('MENU');
          }
        }}
      />

      <PvpModal
        isOpen={pvpOpen}
        userProfile={userProfile}
        selectedChar={selectedChar}
        unlockedChars={unlockedChars}
        roundNotice={pvpRoundNotice}
        onClearRoundNotice={() => setPvpRoundNotice(null)}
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
        firebaseUserEmail={firebaseUser?.email ?? null}
        firebaseEmailVerified={Boolean(firebaseUser?.emailVerified)}
        isFirebaseAdmin={isVerifiedAdminUser(firebaseUser)}
        firebaseQuotaExceeded={firebaseQuotaExceeded}
        hasUnsavedChanges={hasUnsavedChanges}
        lastCloudSaveAt={lastCloudSaveAt}
        manualSaveCooldown={manualSaveCooldown}
        manualSaving={manualSaving}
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
        onUnlockAllWithCode={handleUnlockAllWithCode}
        onManualSaveAll={handleManualSaveAll}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        onAdminSyncRestored={handleAdminSyncRestored}
        onAdminBackupServer={() => handleAdminBackupServer(false)}
        onAdminRestoreServer={handleAdminRestoreServer}
      />

      {grantBanner && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-emerald-950/95 border-2 border-emerald-400 text-emerald-200 font-display text-xs sm:text-sm shadow-[4px_4px_0px_#020617] clip-chamfer-sm max-w-[92vw] text-center">
          {grantBanner}
        </div>
      )}
    </div>
  );
}
