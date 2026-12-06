import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { RESTORED_PLAYER_RECORDS } from './data/restoredPlayers';

export const ADMIN_EMAIL = 'banperikbanper@gmail.com';
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

const ALLOWED_CHAR_IDS = new Set([
  'videotaper',
  'brute',
  'titan',
  'pcman',
  'executioner',
  'tvman',
  'speakerman',
  'injured_tvman',
  'clockman',
  'injured_titan',
  'injured_speakerman',
  'mafia',
]);

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function isQuotaExceededError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /quota exceeded|resource-exhausted/i.test(msg);
}

export function getFirestoreUpgradeUrl(): string {
  return `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIREBASE_DATABASE_ID}/data?openUpgradeDialog=true`;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore once on startup (catches offline / misconfigured databaseId)
let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export function isVerifiedAdminUser(user: User | null): boolean {
  return Boolean(user && user.emailVerified && user.email === ADMIN_EMAIL);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export interface FirestoreProfileData {
  coins: number;
  unlockedChars: Record<string, boolean>;
  customNickname?: string;
  tvmanDamage: number;
  juggernautKilledByTvman: boolean;
  tvmanAchievementUnlocked: boolean;
  titanDamage: number;
  juggernautKilledByTitan: boolean;
  titanAchievementUnlocked: boolean;
  speakermanDamage: number;
  scientistKilledByTitan: number;
  scientistKilledByTvman: number;
  gman4KilledAny: number;
  speakermanAchievementUnlocked: boolean;
  scientistKilledAny: number;
  skullKilledAny: number;
  mafiaAchievementUnlocked: boolean;
  playtimeSeconds: number;
  claimedGrantIds: string[];
  linkedGameIds: string[];
  updatedAt: number;
}

// Tracks the latest known remote snapshot per UID to guarantee rule monotonicity & avoid extra reads
const remoteFloorCache = new Map<
  string,
  {
    exists: boolean;
    linkedGameIds: string[];
    tvmanDamage: number;
    titanDamage: number;
    speakermanDamage: number;
    scientistKilledByTitan: number;
    scientistKilledByTvman: number;
    gman4KilledAny: number;
    scientistKilledAny: number;
    skullKilledAny: number;
    playtimeSeconds: number;
    juggernautKilledByTvman: boolean;
    tvmanAchievementUnlocked: boolean;
    juggernautKilledByTitan: boolean;
    titanAchievementUnlocked: boolean;
    speakermanAchievementUnlocked: boolean;
    mafiaAchievementUnlocked: boolean;
  }
>();

function clampInt(val: unknown, max: number = 1_000_000_000): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(max, Math.floor(val)));
}

function sanitizeUnlockedList(unlocked: Record<string, boolean>): string[] {
  const set = new Set<string>(['videotaper', 'brute']);
  for (const [k, v] of Object.entries(unlocked || {})) {
    if (v && ALLOWED_CHAR_IDS.has(k)) {
      set.add(k);
    }
  }
  return Array.from(set).sort().slice(0, 16);
}

function sanitizeBoundedIds(list: string[], maxItems: number, maxLen: number): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (trimmed.length >= 1 && trimmed.length <= maxLen && SAFE_ID_RE.test(trimmed) && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out.slice(-maxItems);
}

export interface FirestoreLoadResult {
  status: 'ok' | 'empty' | 'error';
  profile: FirestoreProfileData | null;
  quotaExceeded?: boolean;
}

/**
 * Performs a single one-time getDoc read for the authenticated user's profile.
 * Never attaches real-time onSnapshot listeners to conserve Firestore free-tier quota.
 */
export async function loadFirestoreProfile(uid: string): Promise<FirestoreLoadResult> {
  if (!uid || !SAFE_ID_RE.test(uid) || !auth.currentUser || !auth.currentUser.emailVerified) {
    return { status: 'error', profile: null };
  }
  const docPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      remoteFloorCache.set(uid, {
        exists: false,
        linkedGameIds: [],
        tvmanDamage: 0,
        titanDamage: 0,
        speakermanDamage: 0,
        scientistKilledByTitan: 0,
        scientistKilledByTvman: 0,
        gman4KilledAny: 0,
        scientistKilledAny: 0,
        skullKilledAny: 0,
        playtimeSeconds: 0,
        juggernautKilledByTvman: false,
        tvmanAchievementUnlocked: false,
        juggernautKilledByTitan: false,
        titanAchievementUnlocked: false,
        speakermanAchievementUnlocked: false,
        mafiaAchievementUnlocked: false,
      });
      return { status: 'empty', profile: null };
    }

    const raw = snap.data();
    const unlockedChars: Record<string, boolean> = { videotaper: true, brute: true };
    if (Array.isArray(raw.unlockedChars)) {
      for (const item of raw.unlockedChars) {
        if (typeof item === 'string' && ALLOWED_CHAR_IDS.has(item)) {
          unlockedChars[item] = true;
        }
      }
    }

    const updatedMs =
      raw.updatedAt instanceof Timestamp
        ? raw.updatedAt.toMillis()
        : typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
          ? raw.updatedAt
          : 0;

    const linkedGameIds = sanitizeBoundedIds(
      Array.isArray(raw.linkedGameIds) ? raw.linkedGameIds : [],
      5,
      64
    );
    const claimedGrantIds = sanitizeBoundedIds(
      Array.isArray(raw.claimedGrantIds) ? raw.claimedGrantIds : [],
      100,
      48
    );

    const parsed: FirestoreProfileData = {
      coins: clampInt(raw.coins),
      unlockedChars,
      customNickname:
        typeof raw.customNickname === 'string' && raw.customNickname.trim()
          ? raw.customNickname.trim().slice(0, 20)
          : undefined,
      tvmanDamage: clampInt(raw.tvmanDamage),
      juggernautKilledByTvman: Boolean(raw.juggernautKilledByTvman),
      tvmanAchievementUnlocked: Boolean(raw.tvmanAchievementUnlocked),
      titanDamage: clampInt(raw.titanDamage),
      juggernautKilledByTitan: Boolean(raw.juggernautKilledByTitan),
      titanAchievementUnlocked: Boolean(raw.titanAchievementUnlocked),
      speakermanDamage: clampInt(raw.speakermanDamage),
      scientistKilledByTitan: clampInt(raw.scientistKilledByTitan, 1_000_000),
      scientistKilledByTvman: clampInt(raw.scientistKilledByTvman, 1_000_000),
      gman4KilledAny: clampInt(raw.gman4KilledAny, 1_000_000),
      speakermanAchievementUnlocked: Boolean(raw.speakermanAchievementUnlocked),
      scientistKilledAny: clampInt(raw.scientistKilledAny, 1_000_000),
      skullKilledAny: clampInt(raw.skullKilledAny, 1_000_000),
      mafiaAchievementUnlocked: Boolean(raw.mafiaAchievementUnlocked),
      playtimeSeconds: clampInt(raw.playtimeSeconds),
      claimedGrantIds,
      linkedGameIds,
      updatedAt: updatedMs,
    };

    remoteFloorCache.set(uid, {
      exists: true,
      linkedGameIds,
      tvmanDamage: parsed.tvmanDamage,
      titanDamage: parsed.titanDamage,
      speakermanDamage: parsed.speakermanDamage,
      scientistKilledByTitan: parsed.scientistKilledByTitan,
      scientistKilledByTvman: parsed.scientistKilledByTvman,
      gman4KilledAny: parsed.gman4KilledAny,
      scientistKilledAny: parsed.scientistKilledAny,
      skullKilledAny: parsed.skullKilledAny,
      playtimeSeconds: parsed.playtimeSeconds,
      juggernautKilledByTvman: parsed.juggernautKilledByTvman,
      tvmanAchievementUnlocked: parsed.tvmanAchievementUnlocked,
      juggernautKilledByTitan: parsed.juggernautKilledByTitan,
      titanAchievementUnlocked: parsed.titanAchievementUnlocked,
      speakermanAchievementUnlocked: parsed.speakermanAchievementUnlocked,
      mafiaAchievementUnlocked: parsed.mafiaAchievementUnlocked,
    });

    return { status: 'ok', profile: parsed };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      console.warn('Firestore quota exceeded during profile read.');
      return { status: 'error', profile: null, quotaExceeded: true };
    }
    try {
      handleFirestoreError(error, OperationType.GET, docPath);
    } catch {
      return { status: 'error', profile: null };
    }
  }
}

export interface FirestoreSaveResult {
  ok: boolean;
  quotaExceeded?: boolean;
  errorMessage?: string;
}

/**
 * Writes a strictly blueprint-compliant PlayerProfile document to /users/{uid}.
 * Uses setDoc on initial creation and targeted updateDoc afterward to preserve immutable fields.
 */
export async function saveFirestoreProfile(
  uid: string,
  gameUserId: string,
  profile: Omit<FirestoreProfileData, 'linkedGameIds' | 'updatedAt'>
): Promise<FirestoreSaveResult> {
  if (!uid || !SAFE_ID_RE.test(uid) || !auth.currentUser || auth.currentUser.uid !== uid) {
    return { ok: false, errorMessage: 'Нет активной авторизации Firebase.' };
  }
  if (!auth.currentUser.emailVerified) {
    return { ok: false, errorMessage: 'Подтвердите email в Google-аккаунте.' };
  }

  const ref = doc(db, 'users', uid);
  const docPath = `users/${uid}`;

  let floor = remoteFloorCache.get(uid);
  if (!floor) {
    const loaded = await loadFirestoreProfile(uid);
    if (loaded.quotaExceeded) {
      return { ok: false, quotaExceeded: true, errorMessage: 'Дневной лимит Firestore исчерпан.' };
    }
    floor = remoteFloorCache.get(uid);
  }

  const linkedGameIds = sanitizeBoundedIds(
    [...(floor?.linkedGameIds || []), gameUserId],
    5,
    64
  );
  const unlockedList = sanitizeUnlockedList(profile.unlockedChars);
  const claimedGrantIds = sanitizeBoundedIds(profile.claimedGrantIds || [], 100, 48);
  const customNickname = (profile.customNickname || '').trim().slice(0, 20);

  const tvmanDamage = Math.max(floor?.tvmanDamage || 0, clampInt(profile.tvmanDamage));
  const titanDamage = Math.max(floor?.titanDamage || 0, clampInt(profile.titanDamage));
  const speakermanDamage = Math.max(floor?.speakermanDamage || 0, clampInt(profile.speakermanDamage));
  const scientistKilledByTitan = Math.max(
    floor?.scientistKilledByTitan || 0,
    clampInt(profile.scientistKilledByTitan, 1_000_000)
  );
  const scientistKilledByTvman = Math.max(
    floor?.scientistKilledByTvman || 0,
    clampInt(profile.scientistKilledByTvman, 1_000_000)
  );
  const gman4KilledAny = Math.max(floor?.gman4KilledAny || 0, clampInt(profile.gman4KilledAny, 1_000_000));
  const scientistKilledAny = Math.max(
    floor?.scientistKilledAny || 0,
    clampInt(profile.scientistKilledAny, 1_000_000)
  );
  const skullKilledAny = Math.max(
    floor?.skullKilledAny || 0,
    clampInt(profile.skullKilledAny, 1_000_000)
  );
  const playtimeSeconds = Math.max(floor?.playtimeSeconds || 0, clampInt(profile.playtimeSeconds));
  const juggernautKilledByTvman = Boolean(floor?.juggernautKilledByTvman || profile.juggernautKilledByTvman);
  const tvmanAchievementUnlocked = Boolean(floor?.tvmanAchievementUnlocked || profile.tvmanAchievementUnlocked);
  const juggernautKilledByTitan = Boolean(floor?.juggernautKilledByTitan || profile.juggernautKilledByTitan);
  const titanAchievementUnlocked = Boolean(floor?.titanAchievementUnlocked || profile.titanAchievementUnlocked);
  const speakermanAchievementUnlocked = Boolean(
    floor?.speakermanAchievementUnlocked || profile.speakermanAchievementUnlocked
  );
  const mafiaAchievementUnlocked = Boolean(
    floor?.mafiaAchievementUnlocked || profile.mafiaAchievementUnlocked
  );
  const coins = clampInt(profile.coins);

  const mutableFields = {
    linkedGameIds,
    coins,
    unlockedChars: unlockedList,
    customNickname,
    tvmanDamage,
    juggernautKilledByTvman,
    tvmanAchievementUnlocked,
    titanDamage,
    juggernautKilledByTitan,
    titanAchievementUnlocked,
    speakermanDamage,
    scientistKilledByTitan,
    scientistKilledByTvman,
    gman4KilledAny,
    speakermanAchievementUnlocked,
    scientistKilledAny,
    skullKilledAny,
    mafiaAchievementUnlocked,
    playtimeSeconds,
    claimedGrantIds,
    updatedAt: serverTimestamp(),
  };

  try {
    if (floor?.exists) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutableFields,
        schemaVersion: 1,
        createdAt: serverTimestamp(),
      });
    }

    remoteFloorCache.set(uid, {
      exists: true,
      linkedGameIds,
      tvmanDamage,
      titanDamage,
      speakermanDamage,
      scientistKilledByTitan,
      scientistKilledByTvman,
      gman4KilledAny,
      scientistKilledAny,
      skullKilledAny,
      playtimeSeconds,
      juggernautKilledByTvman,
      tvmanAchievementUnlocked,
      juggernautKilledByTitan,
      titanAchievementUnlocked,
      speakermanAchievementUnlocked,
      mafiaAchievementUnlocked,
    });
    return { ok: true };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return { ok: false, quotaExceeded: true, errorMessage: 'Дневной лимит Firestore исчерпан.' };
    }
    try {
      handleFirestoreError(
        error,
        floor?.exists ? OperationType.UPDATE : OperationType.CREATE,
        docPath
      );
    } catch (wrapped) {
      return {
        ok: false,
        errorMessage: wrapped instanceof Error ? wrapped.message : 'Ошибка сохранения в Firestore.',
      };
    }
  }
}

/**
 * Admin-only one-time backup write storing the pre-reset player recovery records in Firestore.
 * Uses a single atomic writeBatch (4 docs total).
 */
export async function syncRestoredSnapshotsToFirestore(): Promise<{
  ok: boolean;
  count: number;
  errorMessage?: string;
  quotaExceeded?: boolean;
}> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user) || !user) {
    return { ok: false, count: 0, errorMessage: 'Доступно только администратору.' };
  }

  try {
    const batch = writeBatch(db);
    let count = 0;

    for (const rec of RESTORED_PLAYER_RECORDS) {
      const ref = doc(db, 'restoredSnapshots', rec.recordKey);
      const existing = await getDoc(ref);
      const safeUnits = rec.units.filter((u) => ALLOWED_CHAR_IDS.has(u)).slice(0, 16);
      if (existing.exists()) {
        batch.update(ref, {
          targetGameId: rec.targetGameId.slice(0, 64),
          targetUsername: rec.targetUsername.slice(0, 32),
          mode: rec.mode,
          coins: clampInt(rec.coins),
          units: safeUnits,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          recordKey: rec.recordKey.slice(0, 64),
          targetGameId: rec.targetGameId.slice(0, 64),
          targetUsername: rec.targetUsername.slice(0, 32),
          grantId: rec.grantId.slice(0, 48),
          mode: rec.mode,
          coins: clampInt(rec.coins),
          units: safeUnits,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      count++;
    }

    await batch.commit();
    return { ok: true, count };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return { ok: false, count: 0, quotaExceeded: true, errorMessage: 'Дневной лимит Firestore исчерпан.' };
    }
    try {
      handleFirestoreError(error, OperationType.WRITE, 'restoredSnapshots');
    } catch (wrapped) {
      return {
        ok: false,
        count: 0,
        errorMessage: wrapped instanceof Error ? wrapped.message : 'Ошибка записи резервных копий.',
      };
    }
  }
}

const SERVER_BACKUP_DOC_ID = 'server_state';
const HASH_HEX_RE = /^[a-f0-9]{8,64}$/;

let cachedServerBackupMeta: { exists: boolean; payloadHash: string } | null = null;

export interface AdminServerBackupDoc {
  payloadJson: string;
  payloadHash: string;
  playerCount: number;
  pendingGrantCount: number;
  updatedAt: number;
}

/**
 * Admin-only 1-read fetch of the single-document server/bot backup from /adminBackups/server_state.
 */
export async function loadAdminServerBackupFromFirestore(): Promise<{
  status: 'ok' | 'empty' | 'error';
  backup: AdminServerBackupDoc | null;
  quotaExceeded?: boolean;
  errorMessage?: string;
}> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user) || !user) {
    return { status: 'error', backup: null, errorMessage: 'Доступно только администратору.' };
  }
  const docPath = `adminBackups/${SERVER_BACKUP_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, 'adminBackups', SERVER_BACKUP_DOC_ID));
    if (!snap.exists()) {
      cachedServerBackupMeta = { exists: false, payloadHash: '' };
      return { status: 'empty', backup: null };
    }
    const raw = snap.data();
    const payloadJson = typeof raw.payloadJson === 'string' ? raw.payloadJson : '';
    const payloadHash = typeof raw.payloadHash === 'string' ? raw.payloadHash : '';
    if (!payloadJson || !HASH_HEX_RE.test(payloadHash)) {
      cachedServerBackupMeta = { exists: true, payloadHash: '' };
      return { status: 'error', backup: null, errorMessage: 'Повреждённый формат резервной копии.' };
    }
    const updatedAt =
      raw.updatedAt instanceof Timestamp
        ? raw.updatedAt.toMillis()
        : typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
          ? raw.updatedAt
          : 0;
    cachedServerBackupMeta = { exists: true, payloadHash };
    return {
      status: 'ok',
      backup: {
        payloadJson,
        payloadHash,
        playerCount: clampInt(raw.playerCount, 100_000),
        pendingGrantCount: clampInt(raw.pendingGrantCount, 100_000),
        updatedAt,
      },
    };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return {
        status: 'error',
        backup: null,
        quotaExceeded: true,
        errorMessage: 'Дневной лимит Firestore исчерпан.',
      };
    }
    try {
      handleFirestoreError(error, OperationType.GET, docPath);
    } catch (wrapped) {
      return {
        status: 'error',
        backup: null,
        errorMessage: wrapped instanceof Error ? wrapped.message : 'Ошибка чтения бэкапа.',
      };
    }
  }
}

/**
 * Admin-only 1-write save of the entire server/bot snapshot into /adminBackups/server_state.
 * Skips Firestore write completely if payloadHash matches the cached remote hash.
 */
export async function saveAdminServerBackupToFirestore(payload: {
  payloadJson: string;
  payloadHash: string;
  playerCount: number;
  pendingGrantCount: number;
}): Promise<{
  ok: boolean;
  skipped?: boolean;
  quotaExceeded?: boolean;
  errorMessage?: string;
}> {
  const user = auth.currentUser;
  if (!isVerifiedAdminUser(user) || !user) {
    return { ok: false, errorMessage: 'Доступно только администратору.' };
  }
  if (
    typeof payload.payloadJson !== 'string' ||
    payload.payloadJson.length < 2 ||
    payload.payloadJson.length > 400_000
  ) {
    return { ok: false, errorMessage: 'Размер резервной копии вне допустимых пределов (до 400 КБ).' };
  }
  if (!HASH_HEX_RE.test(payload.payloadHash)) {
    return { ok: false, errorMessage: 'Некорректная контрольная сумма снимка.' };
  }

  if (!cachedServerBackupMeta) {
    const probe = await loadAdminServerBackupFromFirestore();
    if (probe.quotaExceeded) {
      return { ok: false, quotaExceeded: true, errorMessage: 'Дневной лимит Firestore исчерпан.' };
    }
    if (probe.status === 'error' && !cachedServerBackupMeta) {
      return { ok: false, errorMessage: probe.errorMessage || 'Не удалось проверить текущий бэкап.' };
    }
  }

  if (cachedServerBackupMeta?.exists && cachedServerBackupMeta.payloadHash === payload.payloadHash) {
    return { ok: true, skipped: true };
  }

  const ref = doc(db, 'adminBackups', SERVER_BACKUP_DOC_ID);
  const docPath = `adminBackups/${SERVER_BACKUP_DOC_ID}`;
  const mutable = {
    payloadJson: payload.payloadJson,
    payloadHash: payload.payloadHash,
    playerCount: clampInt(payload.playerCount, 100_000),
    pendingGrantCount: clampInt(payload.pendingGrantCount, 100_000),
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (cachedServerBackupMeta?.exists) {
      await updateDoc(ref, mutable);
    } else {
      await setDoc(ref, {
        backupId: SERVER_BACKUP_DOC_ID,
        ...mutable,
        schemaVersion: 1,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });
    }
    cachedServerBackupMeta = { exists: true, payloadHash: payload.payloadHash };
    return { ok: true, skipped: false };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return { ok: false, quotaExceeded: true, errorMessage: 'Дневной лимит Firestore исчерпан.' };
    }
    try {
      handleFirestoreError(
        error,
        cachedServerBackupMeta?.exists ? OperationType.UPDATE : OperationType.CREATE,
        docPath
      );
    } catch (wrapped) {
      return {
        ok: false,
        errorMessage: wrapped instanceof Error ? wrapped.message : 'Ошибка записи бэкапа в Firestore.',
      };
    }
  }
}

export function clearRemoteFloorCache(uid?: string) {
  if (uid) remoteFloorCache.delete(uid);
  else remoteFloorCache.clear();
  cachedServerBackupMeta = null;
}
