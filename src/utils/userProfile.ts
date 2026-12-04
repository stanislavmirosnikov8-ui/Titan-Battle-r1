export interface UserProfile {
  id: string;
  isTelegram: boolean;
  displayName: string;
  username?: string;
  cloudAvailable?: boolean;
}

export interface CloudPlayerProfile {
  coins: number;
  unlockedChars: Record<string, boolean>;
  customNickname?: string;
  tvmanDamage: number;
  juggernautKilledByTvman: boolean;
  tvmanAchievementUnlocked: boolean;
  updatedAt: number;
}

interface TelegramCloudStorage {
  setItem: (
    key: string,
    value: string,
    callback?: (error: string | null, success?: boolean) => void
  ) => void;
  getItem: (
    key: string,
    callback: (error: string | null, value?: string) => void
  ) => void;
  getItems: (
    keys: string[],
    callback: (error: string | null, values?: Record<string, string>) => void
  ) => void;
  removeItem: (
    key: string,
    callback?: (error: string | null, success?: boolean) => void
  ) => void;
  getKeys: (
    callback: (error: string | null, keys?: string[]) => void
  ) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData?: string;
        version?: string;
        isVersionAtLeast?: (version: string) => boolean;
        CloudStorage?: TelegramCloudStorage;
        initDataUnsafe?: {
          user?: {
            id: number;
            first_name?: string;
            last_name?: string;
            username?: string;
            language_code?: string;
          };
          query_id?: string;
          auth_date?: number;
          hash?: string;
        };
        expand?: () => void;
        ready?: () => void;
      };
    };
  }
}

export const CUSTOM_NICKNAME_KEY = 'titan_arena_custom_nickname';
const TG_CLOUD_PROFILE_KEY = 'titan_arena_profile_v1';

export function isTelegramCloudAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const wa = window.Telegram?.WebApp;
    if (!wa || !wa.CloudStorage) return false;
    if (typeof wa.isVersionAtLeast === 'function' && !wa.isVersionAtLeast('6.9')) {
      return false;
    }
    return typeof wa.CloudStorage.getItem === 'function' && typeof wa.CloudStorage.setItem === 'function';
  } catch {
    return false;
  }
}

function getTelegramCloudItem(key: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!isTelegramCloudAvailable()) {
      resolve(null);
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 3500);

    try {
      window.Telegram!.WebApp!.CloudStorage!.getItem(key, (err, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err || !value) {
          resolve(null);
        } else {
          resolve(value);
        }
      });
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

function setTelegramCloudItem(key: string, value: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!isTelegramCloudAvailable()) {
      resolve(false);
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, 3500);

    try {
      window.Telegram!.WebApp!.CloudStorage!.setItem(key, value, (err, success) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(!err && Boolean(success));
      });
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(false);
      }
    }
  });
}

export function getCustomNickname(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(CUSTOM_NICKNAME_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setCustomNickname(nickname: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = nickname.trim().slice(0, 20);
    if (trimmed) {
      localStorage.setItem(CUSTOM_NICKNAME_KEY, trimmed);
    } else {
      localStorage.removeItem(CUSTOM_NICKNAME_KEY);
    }
  } catch {}
}

/**
 * Resolves the current user's profile.
 * If opened inside Telegram WebApp, gets the active Telegram user's ID and name.
 * If opened in standard browser, uses a dedicated unique browser guest ID.
 */
export function getUserProfile(): UserProfile {
  if (typeof window === 'undefined') {
    return { id: 'server', isTelegram: false, displayName: 'Боец', cloudAvailable: false };
  }

  const customNick = getCustomNickname();

  // Auto-expand Telegram WebApp viewport if available
  try {
    window.Telegram?.WebApp?.ready?.();
    window.Telegram?.WebApp?.expand?.();
  } catch {}

  const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (tgUser && tgUser.id) {
    const id = String(tgUser.id);
    const defaultDisplayName = tgUser.username
      ? `@${tgUser.username}`
      : tgUser.first_name
        ? tgUser.first_name
        : `TG#${id.slice(-4)}`;
    return {
      id,
      isTelegram: true,
      displayName: customNick || defaultDisplayName,
      username: tgUser.username,
      cloudAvailable: isTelegramCloudAvailable(),
    };
  }

  // Fallback for standalone browser: isolated unique guest ID stored in localStorage
  let guestId = '';
  try {
    guestId = localStorage.getItem('titan_arena_guest_id') || '';
    if (!guestId) {
      guestId = 'guest_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36).slice(-4);
      localStorage.setItem('titan_arena_guest_id', guestId);
    }
  } catch {
    guestId = 'guest_local';
  }

  return {
    id: guestId,
    isTelegram: false,
    displayName: customNick || `Гость #${guestId.slice(-4)}`,
    cloudAvailable: false,
  };
}

export function getCoinsStorageKey(userId: string): string {
  return `titan_coins_${userId}`;
}

export function getProfileUpdatedAtKey(userId: string): string {
  return `titan_profile_updated_${userId}`;
}

export function loadLocalUpdatedAt(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getProfileUpdatedAtKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
  } catch {}
  return 0;
}

export function saveLocalUpdatedAt(userId: string, ts: number): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getProfileUpdatedAtKey(userId), String(ts));
  } catch {}
}

export function hasLocalProfileSaved(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(getCoinsStorageKey(userId)) !== null;
  } catch {
    return false;
  }
}

export function loadLocalCoins(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getCoinsStorageKey(userId));
    if (raw !== null) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {}
  return 0;
}

export function saveLocalCoins(userId: string, amount: number) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getCoinsStorageKey(userId), String(Math.max(0, amount)));
  } catch {}
}

export function getUnlockedCharsStorageKey(userId: string): string {
  return `titan_unlocked_chars_${userId}`;
}

export function loadUnlockedChars(userId: string): Record<string, boolean> {
  if (typeof window === 'undefined') return { videotaper: true, brute: true };
  try {
    const raw = localStorage.getItem(getUnlockedCharsStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { videotaper: true, brute: true, ...parsed };
      }
    }
  } catch {}
  return { videotaper: true, brute: true };
}

export function saveUnlockedChars(userId: string, unlocked: Record<string, boolean>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getUnlockedCharsStorageKey(userId), JSON.stringify({ videotaper: true, brute: true, ...unlocked }));
  } catch {}
}

export function getTvmanDamageStorageKey(userId: string): string {
  return `titan_tvman_damage_${userId}`;
}

export function getJuggernautKilledStorageKey(userId: string): string {
  return `titan_juggernaut_killed_tvman_${userId}`;
}

export function getAchievementStorageKey(userId: string): string {
  return `titan_achievement_tv_master_${userId}`;
}

export function loadTvmanDamage(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getTvmanDamageStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) return parsed;
    }
  } catch {}
  return 0;
}

export function saveTvmanDamage(userId: string, amount: number): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getTvmanDamageStorageKey(userId), String(Math.max(0, Math.round(amount))));
  } catch {}
}

export function addTvmanDamage(userId: string, amount: number): number {
  if (typeof window === 'undefined') return 0;
  try {
    const current = loadTvmanDamage(userId);
    const next = current + Math.max(0, amount);
    localStorage.setItem(getTvmanDamageStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function isJuggernautKilledByTvman(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(getJuggernautKilledStorageKey(userId)) === 'true';
  } catch {
    return false;
  }
}

export function markJuggernautKilledByTvman(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getJuggernautKilledStorageKey(userId), 'true');
  } catch {}
}

export function isTvmanAchievementUnlocked(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(getAchievementStorageKey(userId)) === 'true') return true;
    return loadTvmanDamage(userId) >= 6500 && isJuggernautKilledByTvman(userId);
  } catch {
    return false;
  }
}

export function unlockTvmanAchievement(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getAchievementStorageKey(userId), 'true');
  } catch {}
}

export function buildLocalProfileSnapshot(userId: string): CloudPlayerProfile {
  return {
    coins: loadLocalCoins(userId),
    unlockedChars: loadUnlockedChars(userId),
    customNickname: getCustomNickname() || undefined,
    tvmanDamage: loadTvmanDamage(userId),
    juggernautKilledByTvman: isJuggernautKilledByTvman(userId),
    tvmanAchievementUnlocked: isTvmanAchievementUnlocked(userId),
    updatedAt: loadLocalUpdatedAt(userId) || Date.now(),
  };
}

export function applyProfileLocally(userId: string, profile: CloudPlayerProfile): void {
  saveLocalCoins(userId, profile.coins);
  saveUnlockedChars(userId, profile.unlockedChars);
  if (profile.customNickname) {
    setCustomNickname(profile.customNickname);
  }
  saveTvmanDamage(userId, profile.tvmanDamage);
  if (profile.juggernautKilledByTvman) {
    markJuggernautKilledByTvman(userId);
  }
  if (profile.tvmanAchievementUnlocked) {
    unlockTvmanAchievement(userId);
  }
  if (profile.updatedAt) {
    saveLocalUpdatedAt(userId, profile.updatedAt);
  }
}

function sanitizeIncomingProfile(raw: any): CloudPlayerProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const unlockedChars: Record<string, boolean> = { videotaper: true, brute: true };
  if (raw.unlockedChars && typeof raw.unlockedChars === 'object') {
    for (const [k, v] of Object.entries(raw.unlockedChars)) {
      if (v) unlockedChars[k] = true;
    }
  }
  return {
    coins: typeof raw.coins === 'number' && isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : 0,
    unlockedChars,
    customNickname: typeof raw.customNickname === 'string' && raw.customNickname.trim()
      ? raw.customNickname.trim().slice(0, 20)
      : undefined,
    tvmanDamage: typeof raw.tvmanDamage === 'number' && isFinite(raw.tvmanDamage) && raw.tvmanDamage >= 0
      ? Math.floor(raw.tvmanDamage)
      : 0,
    juggernautKilledByTvman: Boolean(raw.juggernautKilledByTvman),
    tvmanAchievementUnlocked: Boolean(raw.tvmanAchievementUnlocked),
    updatedAt: typeof raw.updatedAt === 'number' && isFinite(raw.updatedAt) ? raw.updatedAt : 0,
  };
}

export async function loadProfileFromTelegramCloud(): Promise<CloudPlayerProfile | null> {
  const rawStr = await getTelegramCloudItem(TG_CLOUD_PROFILE_KEY);
  if (!rawStr) return null;
  try {
    const parsed = JSON.parse(rawStr);
    return sanitizeIncomingProfile(parsed);
  } catch {
    return null;
  }
}

export async function saveProfileToTelegramCloud(profile: CloudPlayerProfile): Promise<boolean> {
  if (!isTelegramCloudAvailable()) return false;
  try {
    const compact: CloudPlayerProfile = {
      coins: Math.max(0, Math.floor(profile.coins)),
      unlockedChars: { videotaper: true, brute: true, ...profile.unlockedChars },
      ...(profile.customNickname ? { customNickname: profile.customNickname.slice(0, 20) } : {}),
      tvmanDamage: Math.max(0, Math.floor(profile.tvmanDamage)),
      juggernautKilledByTvman: Boolean(profile.juggernautKilledByTvman),
      tvmanAchievementUnlocked: Boolean(profile.tvmanAchievementUnlocked),
      updatedAt: profile.updatedAt || Date.now(),
    };
    return await setTelegramCloudItem(TG_CLOUD_PROFILE_KEY, JSON.stringify(compact));
  } catch {
    return false;
  }
}

export async function saveProfileEverywhere(
  userId: string,
  profile: CloudPlayerProfile,
  forceSync: boolean = true
): Promise<void> {
  const stamped: CloudPlayerProfile = {
    ...profile,
    unlockedChars: { videotaper: true, brute: true, ...profile.unlockedChars },
    updatedAt: profile.updatedAt || Date.now(),
  };

  applyProfileLocally(userId, stamped);

  // Persist to Telegram CloudStorage (survives remixes, URL changes, and server resets)
  saveProfileToTelegramCloud(stamped).catch(() => {});

  // Persist to backend server
  try {
    await fetch(`/api/profile/${encodeURIComponent(userId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...stamped, forceSync }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Offline or static host fallback
  }
}

function mergeProfiles(
  local: CloudPlayerProfile,
  hasLocal: boolean,
  tgCloud: CloudPlayerProfile | null,
  server: CloudPlayerProfile | null
): CloudPlayerProfile {
  const sources: CloudPlayerProfile[] = [];
  if (hasLocal) sources.push(local);
  if (tgCloud) sources.push(tgCloud);
  if (server) sources.push(server);

  if (sources.length === 0) {
    return local;
  }

  // Merge unlocked characters (union so no unlock is ever lost)
  const unlockedChars: Record<string, boolean> = { videotaper: true, brute: true };
  for (const s of sources) {
    for (const [k, v] of Object.entries(s.unlockedChars)) {
      if (v) unlockedChars[k] = true;
    }
  }

  // Merge cumulative achievements & stats
  const tvmanDamage = Math.max(...sources.map((s) => s.tvmanDamage || 0), 0);
  const juggernautKilledByTvman = sources.some((s) => s.juggernautKilledByTvman);
  const tvmanAchievementUnlocked =
    sources.some((s) => s.tvmanAchievementUnlocked) ||
    (tvmanDamage >= 6500 && juggernautKilledByTvman);

  // Choose coins from the freshest source if timestamps exist, otherwise max
  let coins = 0;
  const stamped = sources.filter((s) => s.updatedAt > 0);
  if (stamped.length > 0) {
    stamped.sort((a, b) => b.updatedAt - a.updatedAt);
    coins = stamped[0].coins;
    // Safety: if freshest source has 0 coins and hasn't unlocked anything extra,
    // check if another source had coins (handles fresh remix or cleared localStorage)
    if (coins === 0 && !hasLocal) {
      coins = Math.max(...sources.map((s) => s.coins || 0), 0);
    } else if (!hasLocal && tgCloud && tgCloud.coins > coins) {
      coins = tgCloud.coins;
    }
  } else {
    coins = Math.max(...sources.map((s) => s.coins || 0), 0);
  }

  const customNickname =
    (hasLocal && local.customNickname) ||
    tgCloud?.customNickname ||
    server?.customNickname ||
    undefined;

  const updatedAt = Math.max(...sources.map((s) => s.updatedAt || 0), Date.now());

  return {
    coins,
    unlockedChars,
    customNickname,
    tvmanDamage,
    juggernautKilledByTvman,
    tvmanAchievementUnlocked,
    updatedAt,
  };
}

/**
 * Full multi-layer synchronization on startup:
 * 1. LocalStorage
 * 2. Telegram WebApp CloudStorage (persists across remixes & domains per bot+user)
 * 3. Backend /api/profile/:userId
 */
export async function syncFullProfile(userId: string): Promise<CloudPlayerProfile> {
  const hasLocal = hasLocalProfileSaved(userId);
  const local = buildLocalProfileSnapshot(userId);
  if (!hasLocal) {
    local.updatedAt = 0;
  }

  const [tgCloud, serverProfile] = await Promise.all([
    loadProfileFromTelegramCloud(),
    (async (): Promise<CloudPlayerProfile | null> => {
      try {
        const res = await fetch(`/api/profile/${encodeURIComponent(userId)}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const data = await res.json();
        return sanitizeIncomingProfile(data);
      } catch {
        return null;
      }
    })(),
  ]);

  const merged = mergeProfiles(local, hasLocal, tgCloud, serverProfile);
  applyProfileLocally(userId, merged);

  // Push merged profile back to Telegram Cloud and Server if anything changed or was missing
  const needTgPush =
    isTelegramCloudAvailable() &&
    (!tgCloud ||
      tgCloud.coins !== merged.coins ||
      Object.keys(merged.unlockedChars).length > Object.keys(tgCloud.unlockedChars).length ||
      tgCloud.tvmanDamage < merged.tvmanDamage ||
      tgCloud.tvmanAchievementUnlocked !== merged.tvmanAchievementUnlocked);

  if (needTgPush) {
    saveProfileToTelegramCloud(merged).catch(() => {});
  }

  const needServerPush =
    !serverProfile ||
    serverProfile.coins !== merged.coins ||
    Object.keys(merged.unlockedChars).length > Object.keys(serverProfile.unlockedChars).length ||
    serverProfile.tvmanDamage < merged.tvmanDamage ||
    serverProfile.tvmanAchievementUnlocked !== merged.tvmanAchievementUnlocked;

  if (needServerPush) {
    fetch(`/api/profile/${encodeURIComponent(userId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...merged, forceSync: true }),
      signal: AbortSignal.timeout(4000),
    }).catch(() => {});
  }

  return merged;
}

/**
 * Generates a portable transfer code for manual backup / cross-URL migration
 */
export function exportProgressCode(userId: string): string {
  const snapshot = buildLocalProfileSnapshot(userId);
  const payload = {
    v: 1,
    c: snapshot.coins,
    u: Object.keys(snapshot.unlockedChars).filter((k) => snapshot.unlockedChars[k]),
    n: snapshot.customNickname || '',
    d: snapshot.tvmanDamage,
    j: snapshot.juggernautKilledByTvman ? 1 : 0,
    a: snapshot.tvmanAchievementUnlocked ? 1 : 0,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return 'TITAN1-' + btoa(binary);
}

/**
 * Restores a portable transfer code into local + cloud + server
 */
export function parseProgressCode(rawCode: string): CloudPlayerProfile | null {
  try {
    const trimmed = rawCode.trim();
    if (!trimmed.startsWith('TITAN1-')) return null;
    const b64 = trimmed.slice('TITAN1-'.length);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    if (!data || data.v !== 1) return null;

    const unlockedChars: Record<string, boolean> = { videotaper: true, brute: true };
    if (Array.isArray(data.u)) {
      for (const id of data.u) {
        if (typeof id === 'string' && id) {
          unlockedChars[id] = true;
        }
      }
    }

    return {
      coins: typeof data.c === 'number' && data.c >= 0 ? Math.floor(data.c) : 0,
      unlockedChars,
      customNickname: typeof data.n === 'string' && data.n.trim() ? data.n.trim().slice(0, 20) : undefined,
      tvmanDamage: typeof data.d === 'number' && data.d >= 0 ? Math.floor(data.d) : 0,
      juggernautKilledByTvman: Boolean(data.j),
      tvmanAchievementUnlocked: Boolean(data.a),
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

// Legacy compatibility helpers
export async function syncCoinsWithServer(userId: string, localCoins: number): Promise<number> {
  const merged = await syncFullProfile(userId);
  return Math.max(localCoins, merged.coins);
}

export async function addCoinOnServer(userId: string, amount: number = 1): Promise<void> {
  try {
    await fetch(`/api/coins/${encodeURIComponent(userId)}/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {}
}

export async function syncProfileWithServer(
  userId: string,
  _localCoins: number,
  _localUnlocked: Record<string, boolean>
): Promise<{ coins: number; unlockedChars: Record<string, boolean> }> {
  const merged = await syncFullProfile(userId);
  return { coins: merged.coins, unlockedChars: merged.unlockedChars };
}

export async function saveProfileToServer(userId: string, coins: number, unlockedChars: Record<string, boolean>) {
  const snapshot = buildLocalProfileSnapshot(userId);
  await saveProfileEverywhere(userId, {
    ...snapshot,
    coins,
    unlockedChars,
    updatedAt: Date.now(),
  });
}
