import { findMatchingRestoredRecords } from '../data/restoredPlayers';
import {
  loadFirestoreProfile,
  saveFirestoreProfile,
  type FirestoreLoadResult,
} from '../firebase';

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
  titanDamage: number;
  juggernautKilledByTitan: boolean;
  titanAchievementUnlocked: boolean;
  speakermanDamage?: number;
  scientistKilledByTitan?: number;
  scientistKilledByTvman?: number;
  gman4KilledAny?: number;
  speakermanAchievementUnlocked?: boolean;
  scientistKilledAny?: number;
  skullKilledAny?: number;
  mafiaAchievementUnlocked?: boolean;
  playtimeSeconds?: number;
  claimedGrantIds?: string[];
  updatedAt: number;
}

export const CLOCKMAN_UNLOCK_PLAYTIME_SECONDS = 3600;

const VALID_CHARACTER_IDS = new Set([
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

const API_BASE = (
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE) ||
  ''
)
  .toString()
  .trim()
  .replace(/\/+$/, '');

export function apiUrl(pathname: string): string {
  return API_BASE ? `${API_BASE}${pathname}` : pathname;
}

function sanitizeGrantIds(raw: unknown, maxLen: number = 100): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && /^[a-zA-Z0-9_-]{3,48}$/.test(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out.slice(-maxLen);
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
          start_param?: string;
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

type TgCloudReadResult =
  | { status: 'ok'; value: string }
  | { status: 'empty' }
  | { status: 'error' };

function getTelegramCloudItemDetailed(key: string): Promise<TgCloudReadResult> {
  return new Promise((resolve) => {
    if (!isTelegramCloudAvailable()) {
      resolve({ status: 'error' });
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ status: 'error' });
      }
    }, 4500);

    try {
      window.Telegram!.WebApp!.CloudStorage!.getItem(key, (err, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err) {
          resolve({ status: 'error' });
        } else if (!value) {
          resolve({ status: 'empty' });
        } else {
          resolve({ status: 'ok', value });
        }
      });
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ status: 'error' });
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

export function getTitanDamageStorageKey(userId: string): string {
  return `titan_titan_damage_${userId}`;
}

export function getDetainerKilledStorageKey(userId: string): string {
  return `titan_detainer_killed_titan_${userId}`;
}

export function getInjuredTitanAchievementStorageKey(userId: string): string {
  return `titan_achievement_injured_titan_${userId}`;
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

export function loadTitanDamage(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getTitanDamageStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) return parsed;
    }
  } catch {}
  return 0;
}

export function addTitanDamage(userId: string, amount: number): number {
  if (typeof window === 'undefined') return 0;
  try {
    const current = loadTitanDamage(userId);
    const next = current + Math.max(0, amount);
    localStorage.setItem(getTitanDamageStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function isDetainerKilledByTitan(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(getDetainerKilledStorageKey(userId)) === 'true';
  } catch {
    return false;
  }
}

export function markDetainerKilledByTitan(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getDetainerKilledStorageKey(userId), 'true');
  } catch {}
}

export function isInjuredTitanAchievementUnlocked(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(getInjuredTitanAchievementStorageKey(userId)) === 'true') return true;
    return loadTitanDamage(userId) >= 6500 && isDetainerKilledByTitan(userId);
  } catch {
    return false;
  }
}

export function unlockInjuredTitanAchievement(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getInjuredTitanAchievementStorageKey(userId), 'true');
  } catch {}
}

export function getSpeakermanDamageStorageKey(userId: string): string {
  return `titan_speakerman_damage_${userId}`;
}

export function getScientistKilledTitanStorageKey(userId: string): string {
  return `titan_scientist_killed_titan_${userId}`;
}

export function getScientistKilledTvmanStorageKey(userId: string): string {
  return `titan_scientist_killed_tvman_${userId}`;
}

export function getGman4KilledAnyStorageKey(userId: string): string {
  return `titan_gman4_killed_any_${userId}`;
}

export function getInjuredSpeakermanAchievementStorageKey(userId: string): string {
  return `titan_achievement_injured_speakerman_${userId}`;
}

export function getScientistKilledAnyStorageKey(userId: string): string {
  return `titan_scientist_killed_any_${userId}`;
}

export function getSkullKilledAnyStorageKey(userId: string): string {
  return `titan_skull_killed_any_${userId}`;
}

export function getMafiaAchievementStorageKey(userId: string): string {
  return `titan_achievement_mafia_${userId}`;
}

export function loadSpeakermanDamage(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getSpeakermanDamageStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) return parsed;
    }
  } catch {}
  return 0;
}

export function addSpeakermanDamage(userId: string, amount: number): number {
  if (typeof window === 'undefined') return 0;
  try {
    const current = loadSpeakermanDamage(userId);
    const next = current + Math.max(0, amount);
    localStorage.setItem(getSpeakermanDamageStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function loadScientistKilledByTitan(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getScientistKilledTitanStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) return parsed;
    }
  } catch {}
  return 0;
}

export function addScientistKilledByTitan(userId: string, count: number = 1): number {
  if (typeof window === 'undefined') return 0;
  try {
    const cur = loadScientistKilledByTitan(userId);
    const next = cur + count;
    localStorage.setItem(getScientistKilledTitanStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function loadScientistKilledByTvman(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getScientistKilledTvmanStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) return parsed;
    }
  } catch {}
  return 0;
}

export function addScientistKilledByTvman(userId: string, count: number = 1): number {
  if (typeof window === 'undefined') return 0;
  try {
    const cur = loadScientistKilledByTvman(userId);
    const next = cur + count;
    localStorage.setItem(getScientistKilledTvmanStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function loadGman4KilledAny(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getGman4KilledAnyStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed)) return parsed;
    }
  } catch {}
  return 0;
}

export function addGman4KilledAny(userId: string, count: number = 1): number {
  if (typeof window === 'undefined') return 0;
  try {
    const cur = loadGman4KilledAny(userId);
    const next = cur + count;
    localStorage.setItem(getGman4KilledAnyStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function isInjuredSpeakermanAchievementUnlocked(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(getInjuredSpeakermanAchievementStorageKey(userId)) === 'true') return true;
    return (
      loadScientistKilledByTitan(userId) >= 2 &&
      loadScientistKilledByTvman(userId) >= 5 &&
      loadGman4KilledAny(userId) >= 5 &&
      loadSpeakermanDamage(userId) >= 10000
    );
  } catch {
    return false;
  }
}

export function unlockInjuredSpeakermanAchievement(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getInjuredSpeakermanAchievementStorageKey(userId), 'true');
  } catch {}
}

export function loadScientistKilledAny(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getScientistKilledAnyStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {}
  return 0;
}

export function addScientistKilledAny(userId: string, count: number = 1): number {
  if (typeof window === 'undefined') return 0;
  try {
    const cur = loadScientistKilledAny(userId);
    const next = cur + Math.max(0, Math.floor(count));
    localStorage.setItem(getScientistKilledAnyStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function loadSkullKilledAny(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getSkullKilledAnyStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {}
  return 0;
}

export function addSkullKilledAny(userId: string, count: number = 1): number {
  if (typeof window === 'undefined') return 0;
  try {
    const cur = loadSkullKilledAny(userId);
    const next = cur + Math.max(0, Math.floor(count));
    localStorage.setItem(getSkullKilledAnyStorageKey(userId), String(next));
    return next;
  } catch {
    return 0;
  }
}

export function isMafiaAchievementUnlocked(userId: string, hasExecutionerOverride?: boolean): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(getMafiaAchievementStorageKey(userId)) === 'true') return true;
    const hasExec =
      hasExecutionerOverride !== undefined
        ? hasExecutionerOverride
        : Boolean(loadUnlockedChars(userId).executioner);
    return hasExec && loadScientistKilledAny(userId) >= 2 && loadSkullKilledAny(userId) >= 5;
  } catch {
    return false;
  }
}

export function unlockMafiaAchievement(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getMafiaAchievementStorageKey(userId), 'true');
  } catch {}
}

export function getPlaytimeStorageKey(userId: string): string {
  return `titan_playtime_seconds_${userId}`;
}

export function loadPlaytimeSeconds(userId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(getPlaytimeStorageKey(userId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
  } catch {}
  return 0;
}

export function savePlaytimeSeconds(userId: string, seconds: number): void {
  if (typeof window === 'undefined') return;
  try {
    const safe = Math.max(0, Math.min(1_000_000_000, Math.floor(seconds)));
    localStorage.setItem(getPlaytimeStorageKey(userId), String(safe));
  } catch {}
}

export function getClaimedGrantsStorageKey(userId: string): string {
  return `titan_claimed_grants_${userId}`;
}

export function loadClaimedGrantIds(userId: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getClaimedGrantsStorageKey(userId));
    if (raw) {
      return sanitizeGrantIds(JSON.parse(raw), 100);
    }
  } catch {}
  return [];
}

export function saveClaimedGrantIds(userId: string, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getClaimedGrantsStorageKey(userId), JSON.stringify(sanitizeGrantIds(ids, 100)));
  } catch {}
}

export function buildLocalProfileSnapshot(userId: string): CloudPlayerProfile {
  const playtimeSeconds = loadPlaytimeSeconds(userId);
  const unlockedChars = loadUnlockedChars(userId);
  if (playtimeSeconds >= CLOCKMAN_UNLOCK_PLAYTIME_SECONDS) {
    unlockedChars.clockman = true;
  }
  const mafiaAch = isMafiaAchievementUnlocked(userId, Boolean(unlockedChars.executioner));
  if (mafiaAch) {
    unlockedChars.mafia = true;
  }
  return {
    coins: loadLocalCoins(userId),
    unlockedChars,
    customNickname: getCustomNickname() || undefined,
    tvmanDamage: loadTvmanDamage(userId),
    juggernautKilledByTvman: isJuggernautKilledByTvman(userId),
    tvmanAchievementUnlocked: isTvmanAchievementUnlocked(userId),
    titanDamage: loadTitanDamage(userId),
    juggernautKilledByTitan: isDetainerKilledByTitan(userId),
    titanAchievementUnlocked: isInjuredTitanAchievementUnlocked(userId),
    speakermanDamage: loadSpeakermanDamage(userId),
    scientistKilledByTitan: loadScientistKilledByTitan(userId),
    scientistKilledByTvman: loadScientistKilledByTvman(userId),
    gman4KilledAny: loadGman4KilledAny(userId),
    speakermanAchievementUnlocked: isInjuredSpeakermanAchievementUnlocked(userId),
    scientistKilledAny: loadScientistKilledAny(userId),
    skullKilledAny: loadSkullKilledAny(userId),
    mafiaAchievementUnlocked: mafiaAch,
    playtimeSeconds,
    claimedGrantIds: loadClaimedGrantIds(userId),
    updatedAt: loadLocalUpdatedAt(userId) || Date.now(),
  };
}

export function applyProfileLocally(userId: string, profile: CloudPlayerProfile): void {
  saveLocalCoins(userId, profile.coins);
  const playtime = Math.max(0, Math.floor(profile.playtimeSeconds || 0));
  const unlocked = { ...profile.unlockedChars };
  if (playtime >= CLOCKMAN_UNLOCK_PLAYTIME_SECONDS) {
    unlocked.clockman = true;
  }
  if (
    profile.mafiaAchievementUnlocked ||
    (unlocked.executioner && (profile.scientistKilledAny || 0) >= 2 && (profile.skullKilledAny || 0) >= 5)
  ) {
    unlocked.mafia = true;
  }
  saveUnlockedChars(userId, unlocked);
  savePlaytimeSeconds(userId, playtime);
  if (Array.isArray(profile.claimedGrantIds)) {
    const mergedIds = sanitizeGrantIds([...loadClaimedGrantIds(userId), ...profile.claimedGrantIds], 100);
    saveClaimedGrantIds(userId, mergedIds);
  }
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
  if (typeof profile.titanDamage === 'number') {
    try {
      localStorage.setItem(getTitanDamageStorageKey(userId), String(Math.max(0, Math.round(profile.titanDamage))));
    } catch {}
  }
  if (profile.juggernautKilledByTitan) {
    markDetainerKilledByTitan(userId);
  }
  if (profile.titanAchievementUnlocked) {
    unlockInjuredTitanAchievement(userId);
  }
  if (typeof profile.speakermanDamage === 'number') {
    try {
      const next = Math.max(loadSpeakermanDamage(userId), Math.round(profile.speakermanDamage));
      localStorage.setItem(getSpeakermanDamageStorageKey(userId), String(next));
    } catch {}
  }
  if (typeof profile.scientistKilledByTitan === 'number') {
    try {
      const next = Math.max(loadScientistKilledByTitan(userId), Math.floor(profile.scientistKilledByTitan));
      localStorage.setItem(getScientistKilledTitanStorageKey(userId), String(next));
    } catch {}
  }
  if (typeof profile.scientistKilledByTvman === 'number') {
    try {
      const next = Math.max(loadScientistKilledByTvman(userId), Math.floor(profile.scientistKilledByTvman));
      localStorage.setItem(getScientistKilledTvmanStorageKey(userId), String(next));
    } catch {}
  }
  if (typeof profile.gman4KilledAny === 'number') {
    try {
      const next = Math.max(loadGman4KilledAny(userId), Math.floor(profile.gman4KilledAny));
      localStorage.setItem(getGman4KilledAnyStorageKey(userId), String(next));
    } catch {}
  }
  if (profile.speakermanAchievementUnlocked) {
    unlockInjuredSpeakermanAchievement(userId);
  }
  if (typeof profile.scientistKilledAny === 'number') {
    try {
      const next = Math.max(loadScientistKilledAny(userId), Math.floor(profile.scientistKilledAny));
      localStorage.setItem(getScientistKilledAnyStorageKey(userId), String(next));
    } catch {}
  }
  if (typeof profile.skullKilledAny === 'number') {
    try {
      const next = Math.max(loadSkullKilledAny(userId), Math.floor(profile.skullKilledAny));
      localStorage.setItem(getSkullKilledAnyStorageKey(userId), String(next));
    } catch {}
  }
  if (
    profile.mafiaAchievementUnlocked ||
    (unlocked.executioner && loadScientistKilledAny(userId) >= 2 && loadSkullKilledAny(userId) >= 5)
  ) {
    unlockMafiaAchievement(userId);
  }
  if (profile.updatedAt) {
    saveLocalUpdatedAt(userId, profile.updatedAt);
  }
}

function sanitizeIncomingProfile(raw: any): CloudPlayerProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const playtimeSeconds =
    typeof raw.playtimeSeconds === 'number' && isFinite(raw.playtimeSeconds) && raw.playtimeSeconds >= 0
      ? Math.min(1_000_000_000, Math.floor(raw.playtimeSeconds))
      : 0;
  const unlockedChars: Record<string, boolean> = { videotaper: true, brute: true };
  if (raw.unlockedChars && typeof raw.unlockedChars === 'object') {
    for (const [k, v] of Object.entries(raw.unlockedChars)) {
      if (v && VALID_CHARACTER_IDS.has(k)) unlockedChars[k] = true;
    }
  }
  if (playtimeSeconds >= CLOCKMAN_UNLOCK_PLAYTIME_SECONDS) {
    unlockedChars.clockman = true;
  }
  return {
    coins: typeof raw.coins === 'number' && isFinite(raw.coins) && raw.coins >= 0 ? Math.min(1_000_000_000, Math.floor(raw.coins)) : 0,
    unlockedChars,
    customNickname: typeof raw.customNickname === 'string' && raw.customNickname.trim()
      ? raw.customNickname.trim().slice(0, 20)
      : undefined,
    tvmanDamage: typeof raw.tvmanDamage === 'number' && isFinite(raw.tvmanDamage) && raw.tvmanDamage >= 0
      ? Math.min(1_000_000_000, Math.floor(raw.tvmanDamage))
      : 0,
    juggernautKilledByTvman: Boolean(raw.juggernautKilledByTvman),
    tvmanAchievementUnlocked: Boolean(raw.tvmanAchievementUnlocked),
    titanDamage: typeof raw.titanDamage === 'number' && isFinite(raw.titanDamage) && raw.titanDamage >= 0
      ? Math.min(1_000_000_000, Math.floor(raw.titanDamage))
      : 0,
    juggernautKilledByTitan: Boolean(raw.juggernautKilledByTitan),
    titanAchievementUnlocked: Boolean(raw.titanAchievementUnlocked),
    speakermanDamage: typeof raw.speakermanDamage === 'number' && isFinite(raw.speakermanDamage) && raw.speakermanDamage >= 0
      ? Math.min(1_000_000_000, Math.floor(raw.speakermanDamage))
      : 0,
    scientistKilledByTitan: typeof raw.scientistKilledByTitan === 'number' && isFinite(raw.scientistKilledByTitan) && raw.scientistKilledByTitan >= 0
      ? Math.min(1_000_000, Math.floor(raw.scientistKilledByTitan))
      : 0,
    scientistKilledByTvman: typeof raw.scientistKilledByTvman === 'number' && isFinite(raw.scientistKilledByTvman) && raw.scientistKilledByTvman >= 0
      ? Math.min(1_000_000, Math.floor(raw.scientistKilledByTvman))
      : 0,
    gman4KilledAny: typeof raw.gman4KilledAny === 'number' && isFinite(raw.gman4KilledAny) && raw.gman4KilledAny >= 0
      ? Math.min(1_000_000, Math.floor(raw.gman4KilledAny))
      : 0,
    speakermanAchievementUnlocked: Boolean(raw.speakermanAchievementUnlocked),
    scientistKilledAny: typeof raw.scientistKilledAny === 'number' && isFinite(raw.scientistKilledAny) && raw.scientistKilledAny >= 0
      ? Math.min(1_000_000, Math.floor(raw.scientistKilledAny))
      : 0,
    skullKilledAny: typeof raw.skullKilledAny === 'number' && isFinite(raw.skullKilledAny) && raw.skullKilledAny >= 0
      ? Math.min(1_000_000, Math.floor(raw.skullKilledAny))
      : 0,
    mafiaAchievementUnlocked: Boolean(raw.mafiaAchievementUnlocked),
    playtimeSeconds,
    claimedGrantIds: sanitizeGrantIds(raw.claimedGrantIds, 100),
    updatedAt: typeof raw.updatedAt === 'number' && isFinite(raw.updatedAt) ? raw.updatedAt : 0,
  };
}

export function isMeaningfulProfile(profile: CloudPlayerProfile): boolean {
  const extraUnits = Object.entries(profile.unlockedChars || {}).filter(
    ([k, v]) => v && k !== 'videotaper' && k !== 'brute'
  ).length;
  return (
    profile.coins > 0 ||
    extraUnits > 0 ||
    profile.tvmanDamage > 0 ||
    profile.titanDamage > 0 ||
    (profile.speakermanDamage || 0) > 0 ||
    (profile.scientistKilledByTitan || 0) > 0 ||
    (profile.scientistKilledByTvman || 0) > 0 ||
    (profile.gman4KilledAny || 0) > 0 ||
    (profile.scientistKilledAny || 0) > 0 ||
    (profile.skullKilledAny || 0) > 0 ||
    profile.juggernautKilledByTvman ||
    profile.tvmanAchievementUnlocked ||
    profile.juggernautKilledByTitan ||
    profile.titanAchievementUnlocked ||
    Boolean(profile.speakermanAchievementUnlocked) ||
    Boolean(profile.mafiaAchievementUnlocked) ||
    (profile.playtimeSeconds || 0) >= 60 ||
    (profile.claimedGrantIds?.length || 0) > 0 ||
    Boolean(profile.customNickname && profile.customNickname.trim())
  );
}

/**
 * Deterministic fingerprint used to skip no-op Firestore/cloud writes.
 * Optionally rounds playtimeSeconds to minute buckets so 1s ticks don't spam quota.
 */
export function getProfileFingerprint(
  profile: CloudPlayerProfile,
  bucketPlaytimeSeconds: number = 1
): string {
  const unlocked = Object.entries(profile.unlockedChars || {})
    .filter(([, v]) => Boolean(v))
    .map(([k]) => k)
    .sort()
    .join(',');
  const grants = sanitizeGrantIds(profile.claimedGrantIds || [], 100).sort().join(',');
  const pt = Math.floor(Math.max(0, profile.playtimeSeconds || 0) / Math.max(1, bucketPlaytimeSeconds));
  return [
    Math.floor(Math.max(0, profile.coins || 0)),
    unlocked,
    (profile.customNickname || '').trim(),
    Math.floor(Math.max(0, profile.tvmanDamage || 0)),
    profile.juggernautKilledByTvman ? 1 : 0,
    profile.tvmanAchievementUnlocked ? 1 : 0,
    Math.floor(Math.max(0, profile.titanDamage || 0)),
    profile.juggernautKilledByTitan ? 1 : 0,
    profile.titanAchievementUnlocked ? 1 : 0,
    Math.floor(Math.max(0, profile.speakermanDamage || 0)),
    Math.floor(Math.max(0, profile.scientistKilledByTitan || 0)),
    Math.floor(Math.max(0, profile.scientistKilledByTvman || 0)),
    Math.floor(Math.max(0, profile.gman4KilledAny || 0)),
    profile.speakermanAchievementUnlocked ? 1 : 0,
    Math.floor(Math.max(0, profile.scientistKilledAny || 0)),
    Math.floor(Math.max(0, profile.skullKilledAny || 0)),
    profile.mafiaAchievementUnlocked ? 1 : 0,
    pt,
    grants,
  ].join('|');
}

async function loadProfileFromTelegramCloudDetailed(): Promise<{
  status: 'ok' | 'empty' | 'error';
  profile: CloudPlayerProfile | null;
}> {
  const res = await getTelegramCloudItemDetailed(TG_CLOUD_PROFILE_KEY);
  if (res.status === 'error') return { status: 'error', profile: null };
  if (res.status === 'empty') return { status: 'empty', profile: null };
  try {
    const parsed = JSON.parse(res.value);
    const sanitized = sanitizeIncomingProfile(parsed);
    if (!sanitized) return { status: 'error', profile: null };
    return { status: 'ok', profile: sanitized };
  } catch {
    return { status: 'error', profile: null };
  }
}

export async function loadProfileFromTelegramCloud(): Promise<CloudPlayerProfile | null> {
  const res = await loadProfileFromTelegramCloudDetailed();
  return res.profile;
}

export async function saveProfileToTelegramCloud(profile: CloudPlayerProfile): Promise<boolean> {
  if (!isTelegramCloudAvailable()) return false;
  try {
    const compactGrants = sanitizeGrantIds(profile.claimedGrantIds, 40);
    const compact: CloudPlayerProfile = {
      coins: Math.max(0, Math.floor(profile.coins)),
      unlockedChars: { videotaper: true, brute: true, ...profile.unlockedChars },
      ...(profile.customNickname ? { customNickname: profile.customNickname.slice(0, 20) } : {}),
      tvmanDamage: Math.max(0, Math.floor(profile.tvmanDamage)),
      juggernautKilledByTvman: Boolean(profile.juggernautKilledByTvman),
      tvmanAchievementUnlocked: Boolean(profile.tvmanAchievementUnlocked),
      titanDamage: Math.max(0, Math.floor(profile.titanDamage)),
      juggernautKilledByTitan: Boolean(profile.juggernautKilledByTitan),
      titanAchievementUnlocked: Boolean(profile.titanAchievementUnlocked),
      speakermanDamage: Math.max(0, Math.floor(profile.speakermanDamage || 0)),
      scientistKilledByTitan: Math.max(0, Math.floor(profile.scientistKilledByTitan || 0)),
      scientistKilledByTvman: Math.max(0, Math.floor(profile.scientistKilledByTvman || 0)),
      gman4KilledAny: Math.max(0, Math.floor(profile.gman4KilledAny || 0)),
      speakermanAchievementUnlocked: Boolean(profile.speakermanAchievementUnlocked),
      scientistKilledAny: Math.max(0, Math.floor(profile.scientistKilledAny || 0)),
      skullKilledAny: Math.max(0, Math.floor(profile.skullKilledAny || 0)),
      mafiaAchievementUnlocked: Boolean(profile.mafiaAchievementUnlocked),
      playtimeSeconds: Math.max(0, Math.floor(profile.playtimeSeconds || 0)),
      ...(compactGrants.length > 0 ? { claimedGrantIds: compactGrants } : {}),
      updatedAt: profile.updatedAt || Date.now(),
    };
    return await setTelegramCloudItem(TG_CLOUD_PROFILE_KEY, JSON.stringify(compact));
  } catch {
    return false;
  }
}

export function getTelegramUsername(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const raw = window.Telegram?.WebApp?.initDataUnsafe?.user?.username;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
}

export interface SaveAllCloudsResult {
  localSaved: boolean;
  telegramSaved: boolean;
  serverSaved: boolean;
  firestoreSaved: boolean;
  firestoreSignedIn: boolean;
  quotaExceeded: boolean;
  errorMessage?: string;
}

/**
 * Explicit manual save triggered by the Settings "Сохранить всё" button.
 * Flushes local progress to localStorage, Telegram CloudStorage, backend server, and Firebase Firestore (if signed in).
 */
export async function saveAllCloudsNow(
  userId: string,
  profile: CloudPlayerProfile,
  firebaseUid?: string | null
): Promise<SaveAllCloudsResult> {
  const mergedGrantIds = sanitizeGrantIds(
    [...loadClaimedGrantIds(userId), ...(profile.claimedGrantIds || [])],
    100
  );
  const stamped: CloudPlayerProfile = {
    ...profile,
    unlockedChars: { videotaper: true, brute: true, ...profile.unlockedChars },
    claimedGrantIds: mergedGrantIds,
    updatedAt: Date.now(),
  };

  applyProfileLocally(userId, stamped);

  const username = getTelegramUsername();

  const [telegramSaved, serverSaved, fsRes] = await Promise.all([
    isTelegramCloudAvailable() ? saveProfileToTelegramCloud(stamped).catch(() => false) : Promise.resolve(false),
    (async () => {
      try {
        const res = await fetch(apiUrl(`/api/profile/${encodeURIComponent(userId)}`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...stamped, ...(username ? { username } : {}), forceSync: true }),
          signal: AbortSignal.timeout(5000),
        });
        return res.ok;
      } catch {
        return false;
      }
    })(),
    firebaseUid
      ? saveFirestoreProfile(firebaseUid, userId, {
          coins: stamped.coins,
          unlockedChars: stamped.unlockedChars,
          customNickname: stamped.customNickname,
          tvmanDamage: stamped.tvmanDamage,
          juggernautKilledByTvman: stamped.juggernautKilledByTvman,
          tvmanAchievementUnlocked: stamped.tvmanAchievementUnlocked,
          titanDamage: stamped.titanDamage,
          juggernautKilledByTitan: stamped.juggernautKilledByTitan,
          titanAchievementUnlocked: stamped.titanAchievementUnlocked,
          speakermanDamage: stamped.speakermanDamage || 0,
          scientistKilledByTitan: stamped.scientistKilledByTitan || 0,
          scientistKilledByTvman: stamped.scientistKilledByTvman || 0,
          gman4KilledAny: stamped.gman4KilledAny || 0,
          speakermanAchievementUnlocked: Boolean(stamped.speakermanAchievementUnlocked),
          scientistKilledAny: stamped.scientistKilledAny || 0,
          skullKilledAny: stamped.skullKilledAny || 0,
          mafiaAchievementUnlocked: Boolean(stamped.mafiaAchievementUnlocked),
          playtimeSeconds: stamped.playtimeSeconds || 0,
          claimedGrantIds: stamped.claimedGrantIds || [],
        })
      : Promise.resolve({ ok: false, quotaExceeded: false, errorMessage: undefined }),
  ]);

  return {
    localSaved: true,
    telegramSaved,
    serverSaved,
    firestoreSaved: fsRes.ok,
    firestoreSignedIn: Boolean(firebaseUid),
    quotaExceeded: Boolean(fsRes.quotaExceeded),
    errorMessage: fsRes.errorMessage,
  };
}

export async function saveProfileEverywhere(
  userId: string,
  profile: CloudPlayerProfile,
  forceSync: boolean = true,
  options?: { localOnly?: boolean }
): Promise<void> {
  const mergedGrantIds = sanitizeGrantIds(
    [...loadClaimedGrantIds(userId), ...(profile.claimedGrantIds || [])],
    100
  );
  const stamped: CloudPlayerProfile = {
    ...profile,
    unlockedChars: { videotaper: true, brute: true, ...profile.unlockedChars },
    claimedGrantIds: mergedGrantIds,
    updatedAt: profile.updatedAt || Date.now(),
  };

  applyProfileLocally(userId, stamped);

  if (options?.localOnly) {
    return;
  }

  // Never blindly overwrite remote clouds with an empty/zero fresh profile
  if (!isMeaningfulProfile(stamped)) {
    return;
  }

  // Persist to Telegram CloudStorage (survives remixes, URL changes, and server resets)
  saveProfileToTelegramCloud(stamped).catch(() => {});

  const username = getTelegramUsername();

  // Persist to backend server
  try {
    await fetch(apiUrl(`/api/profile/${encodeURIComponent(userId)}`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...stamped, ...(username ? { username } : {}), forceSync }),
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
  server: CloudPlayerProfile | null,
  firestore: CloudPlayerProfile | null = null
): CloudPlayerProfile {
  const sources: CloudPlayerProfile[] = [];
  if (hasLocal) sources.push(local);
  if (tgCloud) sources.push(tgCloud);
  if (server) sources.push(server);
  if (firestore) sources.push(firestore);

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
  const titanDamage = Math.max(...sources.map((s) => s.titanDamage || 0), 0);
  const playtimeSeconds = Math.max(...sources.map((s) => s.playtimeSeconds || 0), 0);
  if (playtimeSeconds >= CLOCKMAN_UNLOCK_PLAYTIME_SECONDS) {
    unlockedChars.clockman = true;
  }
  const juggernautKilledByTvman = sources.some((s) => s.juggernautKilledByTvman);
  const tvmanAchievementUnlocked =
    sources.some((s) => s.tvmanAchievementUnlocked) ||
    (tvmanDamage >= 6500 && juggernautKilledByTvman);

  const juggernautKilledByTitan = sources.some((s) => s.juggernautKilledByTitan);
  const titanAchievementUnlocked =
    sources.some((s) => s.titanAchievementUnlocked) ||
    (titanDamage >= 6500 && juggernautKilledByTitan);

  const speakermanDamage = Math.max(...sources.map((s) => s.speakermanDamage || 0), 0);
  const scientistKilledByTitan = Math.max(...sources.map((s) => s.scientistKilledByTitan || 0), 0);
  const scientistKilledByTvman = Math.max(...sources.map((s) => s.scientistKilledByTvman || 0), 0);
  const gman4KilledAny = Math.max(...sources.map((s) => s.gman4KilledAny || 0), 0);
  const speakermanAchievementUnlocked =
    sources.some((s) => s.speakermanAchievementUnlocked) ||
    (scientistKilledByTitan >= 2 &&
      scientistKilledByTvman >= 5 &&
      gman4KilledAny >= 5 &&
      speakermanDamage >= 10000);

  const scientistKilledAny = Math.max(...sources.map((s) => s.scientistKilledAny || 0), 0);
  const skullKilledAny = Math.max(...sources.map((s) => s.skullKilledAny || 0), 0);
  const mafiaAchievementUnlocked =
    sources.some((s) => s.mafiaAchievementUnlocked) ||
    (Boolean(unlockedChars.executioner) && scientistKilledAny >= 2 && skullKilledAny >= 5);
  if (mafiaAchievementUnlocked) {
    unlockedChars.mafia = true;
  }

  // Choose coins from the freshest source if timestamps exist, otherwise max
  let coins = 0;
  const stamped = sources.filter((s) => s.updatedAt > 0);
  if (stamped.length > 0) {
    stamped.sort((a, b) => b.updatedAt - a.updatedAt);
    coins = stamped[0].coins;
    // Safety: if freshest source has 0 coins and another source had coins without new local unlocks,
    // recover the highest balance to avoid empty-session resets wiping coins
    if (coins === 0 && (!hasLocal || !isMeaningfulProfile(local))) {
      coins = Math.max(...sources.map((s) => s.coins || 0), 0);
    } else if (!hasLocal && firestore && firestore.coins > coins) {
      coins = firestore.coins;
    } else if (!hasLocal && tgCloud && tgCloud.coins > coins) {
      coins = tgCloud.coins;
    }
  } else {
    coins = Math.max(...sources.map((s) => s.coins || 0), 0);
  }

  const customNickname =
    (hasLocal && local.customNickname) ||
    firestore?.customNickname ||
    tgCloud?.customNickname ||
    server?.customNickname ||
    undefined;

  const claimedGrantIds = sanitizeGrantIds(
    sources.flatMap((s) => (Array.isArray(s.claimedGrantIds) ? s.claimedGrantIds : [])),
    100
  );

  const updatedAt = Math.max(...sources.map((s) => s.updatedAt || 0), Date.now());

  return {
    coins,
    unlockedChars,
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
    updatedAt,
  };
}

/**
 * Full multi-layer synchronization on startup:
 * 1. LocalStorage
 * 2. Telegram WebApp CloudStorage (persists across remixes & domains per bot+user)
 * 3. Backend /api/profile/:userId
 */
export interface ClaimedGrantInfo {
  coins: number;
  units: string[];
  ids?: string[];
}

export interface ParsedGiftItem {
  id: string;
  coins: number;
  units: string[];
}

export interface ParsedGiftToken {
  username?: string;
  items: ParsedGiftItem[];
}

function decodeBase64UrlToUtf8(b64url: string): string {
  const normalized = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const binary = atob(normalized + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Parses a one-time GIFT1-... reward token (or full URL containing ?grant=GIFT1-...)
 */
export function parseGiftCode(rawInput: string): ParsedGiftToken | null {
  try {
    let token = String(rawInput || '').trim();
    if (!token) return null;

    if (token.startsWith('http://') || token.startsWith('https://')) {
      const parsedUrl = new URL(token);
      token = (parsedUrl.searchParams.get('grant') || '').trim();
    } else if (token.includes('grant=GIFT1-')) {
      const m = token.match(/grant=(GIFT1-[A-Za-z0-9_-]+)/);
      token = m ? m[1] : '';
    }

    if (!token.startsWith('GIFT1-')) return null;
    const body = token.slice('GIFT1-'.length);
    if (!/^[A-Za-z0-9_+/=-]{4,4096}$/.test(body)) return null;

    const json = decodeBase64UrlToUtf8(body);
    const data = JSON.parse(json);
    if (!data || typeof data !== 'object') return null;

    const rawUser = typeof data.u === 'string' ? data.u.replace(/^@+/, '').trim().toLowerCase() : '';
    const username = /^[a-z0-9_]{3,32}$/.test(rawUser) ? rawUser : undefined;

    const parseItem = (raw: any): ParsedGiftItem | null => {
      if (!raw || typeof raw !== 'object') return null;
      const id = typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{3,48}$/.test(raw.id) ? raw.id : '';
      if (!id) return null;
      const coins =
        typeof raw.c === 'number' && isFinite(raw.c) && raw.c >= 0
          ? Math.min(100_000_000, Math.floor(raw.c))
          : 0;
      const units: string[] = Array.isArray(raw.h)
        ? Array.from(new Set<string>(raw.h.filter((u: unknown): u is string => typeof u === 'string' && VALID_CHARACTER_IDS.has(u))))
        : [];
      if (coins <= 0 && units.length === 0) return null;
      return { id, coins, units };
    };

    const items: ParsedGiftItem[] = [];
    if (data.v === 1) {
      const one = parseItem(data);
      if (one) items.push(one);
    } else if (data.v === 2 && Array.isArray(data.g)) {
      for (const entry of data.g.slice(0, 25)) {
        const parsed = parseItem(entry);
        if (parsed) items.push(parsed);
      }
    } else {
      return null;
    }

    if (items.length === 0) return null;
    return { username, items };
  } catch {
    return null;
  }
}

function readPendingUrlGrant(): ParsedGiftToken | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('grant');
    if (fromQuery) {
      const parsed = parseGiftCode(fromQuery);
      if (parsed) return parsed;
    }
    const startParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param;
    if (typeof startParam === 'string' && startParam.startsWith('GIFT1-')) {
      const parsed = parseGiftCode(startParam);
      if (parsed) return parsed;
    }
  } catch {}
  return null;
}

function clearUrlGrantParam(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('grant')) {
      url.searchParams.delete('grant');
      window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
    }
  } catch {}
}

export async function redeemGiftCode(
  userId: string,
  rawCode: string,
  explicitUsername?: string
): Promise<
  | { ok: true; coins: number; units: string[]; profile: CloudPlayerProfile }
  | { ok: false; reason: 'invalid' | 'wrong_user' | 'already_claimed' }
> {
  const parsed = parseGiftCode(rawCode);
  if (!parsed) return { ok: false, reason: 'invalid' };

  const tgUsername = (explicitUsername || getTelegramUsername() || '').replace(/^@+/, '').trim().toLowerCase();
  if (parsed.username && tgUsername && tgUsername !== parsed.username) {
    return { ok: false, reason: 'wrong_user' };
  }

  const snapshot = buildLocalProfileSnapshot(userId);
  const claimedSet = new Set<string>(snapshot.claimedGrantIds || []);
  const freshItems = parsed.items.filter((it) => !claimedSet.has(it.id));
  if (freshItems.length === 0) {
    return { ok: false, reason: 'already_claimed' };
  }

  let addedCoins = 0;
  const addedUnitSet = new Set<string>();
  const unlockedChars: Record<string, boolean> = { videotaper: true, brute: true, ...snapshot.unlockedChars };
  const newIds: string[] = [];

  for (const item of freshItems) {
    addedCoins = Math.min(100_000_000, addedCoins + item.coins);
    for (const u of item.units) {
      if (VALID_CHARACTER_IDS.has(u)) {
        unlockedChars[u] = true;
        addedUnitSet.add(u);
      }
    }
    newIds.push(item.id);
  }

  const updated: CloudPlayerProfile = {
    ...snapshot,
    coins: Math.min(1_000_000_000, Math.max(0, snapshot.coins + addedCoins)),
    unlockedChars,
    claimedGrantIds: sanitizeGrantIds([...claimedSet, ...newIds], 100),
    updatedAt: Date.now(),
  };

  await saveProfileEverywhere(userId, updated, true);
  return { ok: true, coins: addedCoins, units: Array.from(addedUnitSet), profile: updated };
}

export async function syncFullProfile(
  userId: string,
  explicitUsername?: string,
  firebaseUid?: string | null
): Promise<CloudPlayerProfile & { claimedGrant?: ClaimedGrantInfo; firestoreSynced?: boolean; quotaExceeded?: boolean }> {
  const hasLocal = hasLocalProfileSaved(userId);
  const local = buildLocalProfileSnapshot(userId);
  if (!hasLocal) {
    local.updatedAt = 0;
  }

  const tgUsername = explicitUsername || getTelegramUsername();
  const profileUrl = apiUrl(
    tgUsername
      ? `/api/profile/${encodeURIComponent(userId)}?username=${encodeURIComponent(tgUsername)}`
      : `/api/profile/${encodeURIComponent(userId)}`
  );

  let serverClaimedGrant: ClaimedGrantInfo | undefined;

  const [tgCloudRes, serverProfile, firestoreRes] = await Promise.all([
    loadProfileFromTelegramCloudDetailed(),
    (async (): Promise<CloudPlayerProfile | null> => {
      try {
        const res = await fetch(profileUrl, {
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data?.claimedGrant && typeof data.claimedGrant === 'object') {
          const grantCoins = typeof data.claimedGrant.coins === 'number' ? Math.max(0, Math.floor(data.claimedGrant.coins)) : 0;
          const grantUnits = Array.isArray(data.claimedGrant.units)
            ? data.claimedGrant.units.filter((u: unknown): u is string => typeof u === 'string' && VALID_CHARACTER_IDS.has(u))
            : [];
          const grantIds = sanitizeGrantIds(data.claimedGrant.ids, 50);
          if (grantCoins > 0 || grantUnits.length > 0) {
            serverClaimedGrant = { coins: grantCoins, units: grantUnits, ids: grantIds };
          }
        }
        return sanitizeIncomingProfile(data);
      } catch {
        return null;
      }
    })(),
    firebaseUid
      ? loadFirestoreProfile(firebaseUid)
      : Promise.resolve<FirestoreLoadResult>({ status: 'empty', profile: null }),
  ]);

  const tgCloud = tgCloudRes.profile;
  const firestoreProfile: CloudPlayerProfile | null = firestoreRes.profile
    ? {
        coins: firestoreRes.profile.coins,
        unlockedChars: firestoreRes.profile.unlockedChars,
        customNickname: firestoreRes.profile.customNickname,
        tvmanDamage: firestoreRes.profile.tvmanDamage,
        juggernautKilledByTvman: firestoreRes.profile.juggernautKilledByTvman,
        tvmanAchievementUnlocked: firestoreRes.profile.tvmanAchievementUnlocked,
        titanDamage: firestoreRes.profile.titanDamage,
        juggernautKilledByTitan: firestoreRes.profile.juggernautKilledByTitan,
        titanAchievementUnlocked: firestoreRes.profile.titanAchievementUnlocked,
        speakermanDamage: firestoreRes.profile.speakermanDamage,
        scientistKilledByTitan: firestoreRes.profile.scientistKilledByTitan,
        scientistKilledByTvman: firestoreRes.profile.scientistKilledByTvman,
        gman4KilledAny: firestoreRes.profile.gman4KilledAny,
        speakermanAchievementUnlocked: firestoreRes.profile.speakermanAchievementUnlocked,
        scientistKilledAny: firestoreRes.profile.scientistKilledAny,
        skullKilledAny: firestoreRes.profile.skullKilledAny,
        mafiaAchievementUnlocked: firestoreRes.profile.mafiaAchievementUnlocked,
        playtimeSeconds: firestoreRes.profile.playtimeSeconds,
        claimedGrantIds: firestoreRes.profile.claimedGrantIds,
        updatedAt: firestoreRes.profile.updatedAt,
      }
    : null;

  // Subtract newly claimed grant coins & remove its newly added IDs from serverProfile before base merge
  // so we can deduplicate against local/Telegram CloudStorage/Firestore claimedGrantIds cleanly
  const newServerIdSet = new Set(serverClaimedGrant?.ids || []);
  const serverBaseProfile =
    serverProfile && serverClaimedGrant
      ? {
          ...serverProfile,
          coins: Math.max(0, serverProfile.coins - serverClaimedGrant.coins),
          claimedGrantIds: (serverProfile.claimedGrantIds || []).filter((id) => !newServerIdSet.has(id)),
        }
      : serverProfile;

  const merged = mergeProfiles(local, hasLocal, tgCloud, serverBaseProfile, firestoreProfile);
  const claimedSet = new Set<string>(merged.claimedGrantIds || []);

  let totalGrantCoins = 0;
  const totalGrantUnits = new Set<string>();
  const newlyClaimedIds: string[] = [];

  if (serverClaimedGrant) {
    const serverIds = serverClaimedGrant.ids || [];
    const alreadyAllClaimed = serverIds.length > 0 && serverIds.every((id) => claimedSet.has(id));
    if (!alreadyAllClaimed) {
      totalGrantCoins += serverClaimedGrant.coins;
      for (const unitId of serverClaimedGrant.units) {
        merged.unlockedChars[unitId] = true;
        totalGrantUnits.add(unitId);
      }
      for (const id of serverIds) {
        claimedSet.add(id);
        newlyClaimedIds.push(id);
      }
    }
  }

  // Also redeem any ?grant=GIFT1-... passed by the Telegram bot link (works offline / on GitHub Pages!)
  const urlGrant = readPendingUrlGrant();
  if (urlGrant) {
    const normTgUser = (tgUsername || '').replace(/^@+/, '').trim().toLowerCase();
    const userMatches = !urlGrant.username || !normTgUser || urlGrant.username === normTgUser;
    if (userMatches) {
      for (const item of urlGrant.items) {
        if (claimedSet.has(item.id)) continue;
        totalGrantCoins = Math.min(100_000_000, totalGrantCoins + item.coins);
        for (const u of item.units) {
          if (VALID_CHARACTER_IDS.has(u)) {
            merged.unlockedChars[u] = true;
            totalGrantUnits.add(u);
          }
        }
        claimedSet.add(item.id);
        newlyClaimedIds.push(item.id);
      }
    }
    clearUrlGrantParam();
  }

  // Apply one-time pre-reset recovery records (deduplicated by immutable grantId, safe across restarts)
  const recoveryRecords = findMatchingRestoredRecords(userId, tgUsername);
  for (const rec of recoveryRecords) {
    if (claimedSet.has(rec.grantId)) continue;
    if (rec.mode === 'min_snapshot') {
      const missingCoins = Math.max(0, rec.coins - merged.coins);
      let addedAnyUnit = false;
      for (const u of rec.units) {
        if (VALID_CHARACTER_IDS.has(u) && !merged.unlockedChars[u]) {
          merged.unlockedChars[u] = true;
          totalGrantUnits.add(u);
          addedAnyUnit = true;
        }
      }
      if (missingCoins > 0) {
        totalGrantCoins = Math.min(100_000_000, totalGrantCoins + missingCoins);
      }
      claimedSet.add(rec.grantId);
      newlyClaimedIds.push(rec.grantId);
      if (missingCoins === 0 && !addedAnyUnit) {
        // Player already has this exact progress; mark claimed silently without re-notifying
        continue;
      }
    } else {
      totalGrantCoins = Math.min(100_000_000, totalGrantCoins + rec.coins);
      for (const u of rec.units) {
        if (VALID_CHARACTER_IDS.has(u)) {
          merged.unlockedChars[u] = true;
          totalGrantUnits.add(u);
        }
      }
      claimedSet.add(rec.grantId);
      newlyClaimedIds.push(rec.grantId);
    }
  }

  let claimedGrant: ClaimedGrantInfo | undefined;
  if (totalGrantCoins > 0 || totalGrantUnits.size > 0) {
    merged.coins = Math.min(1_000_000_000, Math.max(0, merged.coins + totalGrantCoins));
    merged.claimedGrantIds = sanitizeGrantIds(Array.from(claimedSet), 100);
    merged.updatedAt = Date.now();
    claimedGrant = {
      coins: totalGrantCoins,
      units: Array.from(totalGrantUnits),
      ids: newlyClaimedIds,
    };
  } else if (newlyClaimedIds.length > 0) {
    merged.claimedGrantIds = sanitizeGrantIds(Array.from(claimedSet), 100);
  }

  applyProfileLocally(userId, merged);

  const meaningful = isMeaningfulProfile(merged);

  // CRITICAL FIX: NEVER overwrite Telegram CloudStorage when its read failed/timed out (status === 'error'),
  // and NEVER overwrite an empty cloud with an empty 0-coin profile!
  const needTgPush =
    meaningful &&
    isTelegramCloudAvailable() &&
    tgCloudRes.status !== 'error' &&
    (Boolean(claimedGrant) ||
      tgCloudRes.status === 'empty' ||
      (tgCloud !== null &&
        (tgCloud.coins !== merged.coins ||
          Object.keys(merged.unlockedChars).length > Object.keys(tgCloud.unlockedChars).length ||
          (merged.claimedGrantIds?.length || 0) > (tgCloud.claimedGrantIds?.length || 0) ||
          tgCloud.tvmanDamage < merged.tvmanDamage ||
          (tgCloud.titanDamage || 0) < merged.titanDamage ||
          (tgCloud.speakermanDamage || 0) < (merged.speakermanDamage || 0) ||
          (tgCloud.scientistKilledByTitan || 0) < (merged.scientistKilledByTitan || 0) ||
          (tgCloud.scientistKilledByTvman || 0) < (merged.scientistKilledByTvman || 0) ||
          (tgCloud.gman4KilledAny || 0) < (merged.gman4KilledAny || 0) ||
          Boolean(tgCloud.juggernautKilledByTitan) !== merged.juggernautKilledByTitan ||
          (tgCloud.playtimeSeconds || 0) < (merged.playtimeSeconds || 0) ||
          tgCloud.tvmanAchievementUnlocked !== merged.tvmanAchievementUnlocked ||
          Boolean(tgCloud.titanAchievementUnlocked) !== merged.titanAchievementUnlocked ||
          Boolean(tgCloud.speakermanAchievementUnlocked) !== Boolean(merged.speakermanAchievementUnlocked) ||
          (tgCloud.scientistKilledAny || 0) < (merged.scientistKilledAny || 0) ||
          (tgCloud.skullKilledAny || 0) < (merged.skullKilledAny || 0) ||
          Boolean(tgCloud.mafiaAchievementUnlocked) !== Boolean(merged.mafiaAchievementUnlocked))));

  if (needTgPush) {
    saveProfileToTelegramCloud(merged).catch(() => {});
  }

  const needServerPush =
    meaningful &&
    (Boolean(claimedGrant) ||
      !serverProfile ||
      serverProfile.coins !== merged.coins ||
      Object.keys(merged.unlockedChars).length > Object.keys(serverProfile.unlockedChars).length ||
      (merged.claimedGrantIds?.length || 0) > (serverProfile.claimedGrantIds?.length || 0) ||
      serverProfile.tvmanDamage < merged.tvmanDamage ||
      (serverProfile.titanDamage || 0) < merged.titanDamage ||
      (serverProfile.speakermanDamage || 0) < (merged.speakermanDamage || 0) ||
      (serverProfile.scientistKilledByTitan || 0) < (merged.scientistKilledByTitan || 0) ||
      (serverProfile.scientistKilledByTvman || 0) < (merged.scientistKilledByTvman || 0) ||
      (serverProfile.gman4KilledAny || 0) < (merged.gman4KilledAny || 0) ||
      Boolean(serverProfile.juggernautKilledByTitan) !== merged.juggernautKilledByTitan ||
      (serverProfile.playtimeSeconds || 0) < (merged.playtimeSeconds || 0) ||
      serverProfile.tvmanAchievementUnlocked !== merged.tvmanAchievementUnlocked ||
      Boolean(serverProfile.titanAchievementUnlocked) !== merged.titanAchievementUnlocked ||
      Boolean(serverProfile.speakermanAchievementUnlocked) !== Boolean(merged.speakermanAchievementUnlocked) ||
      (serverProfile.scientistKilledAny || 0) < (merged.scientistKilledAny || 0) ||
      (serverProfile.skullKilledAny || 0) < (merged.skullKilledAny || 0) ||
      Boolean(serverProfile.mafiaAchievementUnlocked) !== Boolean(merged.mafiaAchievementUnlocked));

  if (needServerPush) {
    fetch(apiUrl(`/api/profile/${encodeURIComponent(userId)}`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...merged, ...(tgUsername ? { username: tgUsername } : {}), forceSync: true }),
      signal: AbortSignal.timeout(4000),
    }).catch(() => {});
  }

  // Quota-friendly Firestore sync on startup/sign-in: only write if signed in, meaningful, read succeeded,
  // and local/TG/server actually has newer/richer data than what Firestore already stores.
  let quotaExceeded = Boolean(firestoreRes.quotaExceeded);
  if (
    firebaseUid &&
    meaningful &&
    firestoreRes.status !== 'error' &&
    (Boolean(claimedGrant) ||
      firestoreRes.status === 'empty' ||
      (firestoreProfile !== null &&
        getProfileFingerprint(merged, 60) !== getProfileFingerprint(firestoreProfile, 60)))
  ) {
    const fsWrite = await saveFirestoreProfile(firebaseUid, userId, {
      coins: merged.coins,
      unlockedChars: merged.unlockedChars,
      customNickname: merged.customNickname,
      tvmanDamage: merged.tvmanDamage,
      juggernautKilledByTvman: merged.juggernautKilledByTvman,
      tvmanAchievementUnlocked: merged.tvmanAchievementUnlocked,
      titanDamage: merged.titanDamage,
      juggernautKilledByTitan: merged.juggernautKilledByTitan,
      titanAchievementUnlocked: merged.titanAchievementUnlocked,
      speakermanDamage: merged.speakermanDamage || 0,
      scientistKilledByTitan: merged.scientistKilledByTitan || 0,
      scientistKilledByTvman: merged.scientistKilledByTvman || 0,
      gman4KilledAny: merged.gman4KilledAny || 0,
      speakermanAchievementUnlocked: Boolean(merged.speakermanAchievementUnlocked),
      scientistKilledAny: merged.scientistKilledAny || 0,
      skullKilledAny: merged.skullKilledAny || 0,
      mafiaAchievementUnlocked: Boolean(merged.mafiaAchievementUnlocked),
      playtimeSeconds: merged.playtimeSeconds || 0,
      claimedGrantIds: merged.claimedGrantIds || [],
    });
    if (fsWrite.quotaExceeded) quotaExceeded = true;
  }

  return {
    ...merged,
    ...(claimedGrant ? { claimedGrant } : {}),
    firestoreSynced: Boolean(firebaseUid && firestoreRes.status !== 'error' && !quotaExceeded),
    quotaExceeded,
  };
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
    td: snapshot.titanDamage,
    jd: snapshot.juggernautKilledByTitan ? 1 : 0,
    ta: snapshot.titanAchievementUnlocked ? 1 : 0,
    sd: snapshot.speakermanDamage || 0,
    st: snapshot.scientistKilledByTitan || 0,
    sv: snapshot.scientistKilledByTvman || 0,
    g4: snapshot.gman4KilledAny || 0,
    sa: snapshot.speakermanAchievementUnlocked ? 1 : 0,
    sca: snapshot.scientistKilledAny || 0,
    ska: snapshot.skullKilledAny || 0,
    ma: snapshot.mafiaAchievementUnlocked ? 1 : 0,
    p: snapshot.playtimeSeconds || 0,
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

    const playtimeSeconds = typeof data.p === 'number' && data.p >= 0 ? Math.floor(data.p) : 0;
    const unlockedChars: Record<string, boolean> = { videotaper: true, brute: true };
    if (Array.isArray(data.u)) {
      for (const id of data.u) {
        if (typeof id === 'string' && id) {
          unlockedChars[id] = true;
        }
      }
    }
    if (playtimeSeconds >= CLOCKMAN_UNLOCK_PLAYTIME_SECONDS) {
      unlockedChars.clockman = true;
    }

    return {
      coins: typeof data.c === 'number' && data.c >= 0 ? Math.floor(data.c) : 0,
      unlockedChars,
      customNickname: typeof data.n === 'string' && data.n.trim() ? data.n.trim().slice(0, 20) : undefined,
      tvmanDamage: typeof data.d === 'number' && data.d >= 0 ? Math.floor(data.d) : 0,
      juggernautKilledByTvman: Boolean(data.j),
      tvmanAchievementUnlocked: Boolean(data.a),
      titanDamage: typeof data.td === 'number' && data.td >= 0 ? Math.floor(data.td) : 0,
      juggernautKilledByTitan: Boolean(data.jd),
      titanAchievementUnlocked: Boolean(data.ta),
      speakermanDamage: typeof data.sd === 'number' && data.sd >= 0 ? Math.floor(data.sd) : 0,
      scientistKilledByTitan: typeof data.st === 'number' && data.st >= 0 ? Math.floor(data.st) : 0,
      scientistKilledByTvman: typeof data.sv === 'number' && data.sv >= 0 ? Math.floor(data.sv) : 0,
      gman4KilledAny: typeof data.g4 === 'number' && data.g4 >= 0 ? Math.floor(data.g4) : 0,
      speakermanAchievementUnlocked: Boolean(data.sa),
      scientistKilledAny: typeof data.sca === 'number' && data.sca >= 0 ? Math.floor(data.sca) : 0,
      skullKilledAny: typeof data.ska === 'number' && data.ska >= 0 ? Math.floor(data.ska) : 0,
      mafiaAchievementUnlocked: Boolean(data.ma),
      playtimeSeconds,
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
    await fetch(apiUrl(`/api/coins/${encodeURIComponent(userId)}/add`), {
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
