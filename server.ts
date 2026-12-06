import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import http from 'http';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { fileURLToPath } from 'url';
import { initializeApp as initFirebaseAdminApp, getApps as getFirebaseAdminApps } from 'firebase-admin/app';
import { getAuth as getFirebaseAdminAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json';

dotenv.config();

const ADMIN_FIREBASE_EMAIL = 'banperikbanper@gmail.com';
const MAX_BACKUP_PAYLOAD_CHARS = 395_000;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

if (!getFirebaseAdminApps().length) {
  initFirebaseAdminApp({ projectId: firebaseConfig.projectId });
}
const firebaseAdminAuth = getFirebaseAdminAuth();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GITHUB_APP_URL = 'https://stanislavmirosnikov8-ui.github.io/Titan-Battle-r1/';
const BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const rawBotUrl = (process.env.BOT_WEBAPP_URL || GITHUB_APP_URL).trim();
const APP_URL = rawBotUrl.startsWith('http') ? rawBotUrl : GITHUB_APP_URL;

let lastUpdateId = 0;
let isPollingRunning = false;
let cachedBotUsername = '';

async function ensureBotUsername(): Promise<string> {
  if (cachedBotUsername) return cachedBotUsername;
  if (!BOT_TOKEN) return '';
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getMe`, {
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json();
    const raw = typeof data?.result?.username === 'string' ? data.result.username.trim() : '';
    if (data?.ok && /^[a-zA-Z0-9_]{3,64}$/.test(raw)) {
      cachedBotUsername = raw;
      console.log(`[Telegram Bot] Resolved bot username: @${cachedBotUsername}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[Telegram Bot] getMe failed:', msg);
  }
  return cachedBotUsername;
}

async function getBotDmUrl(startParam: string = 'play'): Promise<string | null> {
  const uname = await ensureBotUsername();
  if (!uname) return null;
  const safeParam = /^[a-zA-Z0-9_-]{1,64}$/.test(startParam) ? startParam : 'play';
  return `https://t.me/${uname}?start=${safeParam}`;
}

const ADMIN_TG_USERNAME = 'perezc4el';
const BASE_PAGE_SIZE = 3;
const AUTO_REPORT_INTERVAL_MS = 30 * 60 * 1000;

const dataDir = path.join(__dirname, '.data');
const coinsFile = path.join(dataDir, 'user_coins.json');
const profilesFile = path.join(dataDir, 'user_profiles.json');
const usernameMapFile = path.join(dataDir, 'username_map.json');
const pendingGrantsFile = path.join(dataDir, 'pending_grants.json');
const adminStateFile = path.join(dataDir, 'admin_state.json');
const userChatsFile = path.join(dataDir, 'user_chats.json');

const UNIT_DISPLAY_NAMES: Record<string, string> = {
  videotaper: 'Prototype Videotaper',
  brute: 'Prototype Brute',
  titan: 'Upgrade Titan Camera Man',
  pcman: 'PC Man Titan',
  executioner: 'Semi-Titan Executioner',
  tvman: 'Upgrade Titan TV Man',
  speakerman: 'Upgrade Titan Speaker Man',
  injured_tvman: 'Injured Upgrade Titan TV Man',
  injured_titan: 'Injured Titan Camera Man',
  injured_speakerman: 'Injured Overloaded Upgrade Titan Speaker Man',
  clockman: 'Titan Clock Man',
  mafia: 'Semi-Titan Mafia',
};

const UNIT_ALIASES: Record<string, string> = {
  videotaper: 'videotaper',
  'prototype videotaper': 'videotaper',
  'видеотапер': 'videotaper',
  'тапер': 'videotaper',
  'прототип видеотапер': 'videotaper',

  brute: 'brute',
  'prototype brute': 'brute',
  'брут': 'brute',
  'прототип брут': 'brute',

  titan: 'titan',
  'upgrade titan camera man': 'titan',
  'upgrade titan cameraman': 'titan',
  'titan camera man': 'titan',
  'titan cameraman': 'titan',
  cameraman: 'titan',
  utc: 'titan',
  utcm: 'titan',
  'титан камерамен': 'titan',
  'титан камера мен': 'titan',
  'апгрейд титан камерамен': 'titan',
  'апгрейд титан камера мен': 'titan',
  'камерамен': 'titan',

  pcman: 'pcman',
  'pc man': 'pcman',
  'pc man titan': 'pcman',
  pc: 'pcman',
  'пк мен': 'pcman',
  'пкмен': 'pcman',
  'пк мен титан': 'pcman',
  'титан пк': 'pcman',

  executioner: 'executioner',
  'semi titan executioner': 'executioner',
  'полутитан палач': 'executioner',
  'палач': 'executioner',
  'экзекуционер': 'executioner',
  'экзекутор': 'executioner',

  tvman: 'tvman',
  'tv man': 'tvman',
  'upgrade titan tv man': 'tvman',
  'upgrade titan tvman': 'tvman',
  'titan tv man': 'tvman',
  'titan tvman': 'tvman',
  uttv: 'tvman',
  uttvm: 'tvman',
  'тв мен': 'tvman',
  'твмен': 'tvman',
  'титан тв мен': 'tvman',
  'титан твмен': 'tvman',
  'апгрейд титан тв мен': 'tvman',

  speakerman: 'speakerman',
  'speaker man': 'speakerman',
  'upgrade titan speaker man': 'speakerman',
  'upgrade titan speakerman': 'speakerman',
  'titan speaker man': 'speakerman',
  'titan speakerman': 'speakerman',
  utsm: 'speakerman',
  'спикермен': 'speakerman',
  'спикер мен': 'speakerman',
  'титан спикермен': 'speakerman',
  'титан спикер мен': 'speakerman',
  'апгрейд титан спикермен': 'speakerman',

  injured_tvman: 'injured_tvman',
  'injured tvman': 'injured_tvman',
  'injured tv man': 'injured_tvman',
  'injured upgrade titan tv man': 'injured_tvman',
  'injured upgrade titan tvman': 'injured_tvman',
  injured: 'injured_tvman',
  'раненый тв мен': 'injured_tvman',
  'раненый твмен': 'injured_tvman',
  'раненый титан тв мен': 'injured_tvman',
  'поврежденный тв мен': 'injured_tvman',

  injured_titan: 'injured_titan',
  'injured titan': 'injured_titan',
  'injured titan camera man': 'injured_titan',
  'injured titan cameraman': 'injured_titan',
  'injured utcm': 'injured_titan',
  'injured cameraman': 'injured_titan',
  'раненый титан камерамен': 'injured_titan',
  'раненый титан камера мен': 'injured_titan',
  'раненый камерамен': 'injured_titan',
  'раненый камера мен': 'injured_titan',
  'поврежденный титан камерамен': 'injured_titan',

  injured_speakerman: 'injured_speakerman',
  'injured speakerman': 'injured_speakerman',
  'injured speaker man': 'injured_speakerman',
  'injured overloaded': 'injured_speakerman',
  'injured overloaded speakerman': 'injured_speakerman',
  'injured overloaded speaker man': 'injured_speakerman',
  'injured overloaded upgrade titan speaker man': 'injured_speakerman',
  'injured overloaded upgrade titan speakerman': 'injured_speakerman',
  'overloaded speakerman': 'injured_speakerman',
  'overloaded utsm': 'injured_speakerman',
  'injured utsm': 'injured_speakerman',
  ioutsm: 'injured_speakerman',
  'раненый спикермен': 'injured_speakerman',
  'перегруженный спикермен': 'injured_speakerman',
  'раненый перегруженный спикермен': 'injured_speakerman',
  'раненый титан спикермен': 'injured_speakerman',

  clockman: 'clockman',
  'clock man': 'clockman',
  'titan clock man': 'clockman',
  'titan clockman': 'clockman',
  clock: 'clockman',
  'клок': 'clockman',
  'клокмен': 'clockman',
  'клок мен': 'clockman',
  'титан клокмен': 'clockman',
  'титан клок мен': 'clockman',
  'клок титан': 'clockman',
  'часовщик': 'clockman',

  mafia: 'mafia',
  'semi titan mafia': 'mafia',
  'mafia toilet': 'mafia',
  'mafia mutant': 'mafia',
  'semi-titan mafia': 'mafia',
  'мафия': 'mafia',
  'полутитан мафия': 'mafia',
  'семи титан мафия': 'mafia',
};

function resolveUnitId(rawName: string): string | null {
  const cleaned = rawName
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .trim();
  if (!cleaned) return null;
  if (UNIT_ALIASES[cleaned]) return UNIT_ALIASES[cleaned];
  const underscores = cleaned.replace(/\s+/g, '_');
  if (UNIT_DISPLAY_NAMES[underscores]) return underscores;
  return null;
}

function normalizeTgUsername(raw: string): string {
  const cleaned = String(raw || '').replace(/^@+/, '').trim().toLowerCase();
  return /^[a-z0-9_]{3,32}$/.test(cleaned) ? cleaned : '';
}

function isSafeUserId(raw: string): boolean {
  return /^[a-zA-Z0-9_-]{1,64}$/.test(raw);
}

function sanitizeGrantIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && /^[a-zA-Z0-9_-]{3,48}$/.test(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out.slice(-100);
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
    }
  } catch {}
  return fallback;
}

function writeJsonFile(filePath: string, data: unknown) {
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn(`[Server] Failed to write ${path.basename(filePath)}:`, err);
  }
}

function getCoinsData(): Record<string, number> {
  return readJsonFile<Record<string, number>>(coinsFile, {});
}

function saveCoinsData(data: Record<string, number>) {
  writeJsonFile(coinsFile, data);
}

function getProfilesData(): Record<string, any> {
  return readJsonFile<Record<string, any>>(profilesFile, {});
}

function saveProfilesData(data: Record<string, any>) {
  writeJsonFile(profilesFile, data);
}

function getUsernameMap(): Record<string, string> {
  return readJsonFile<Record<string, string>>(usernameMapFile, {});
}

function saveUsernameMapping(username: string, userId: string) {
  const norm = normalizeTgUsername(username);
  if (!norm || !userId || userId.startsWith('guest_') || !isSafeUserId(userId)) return;
  const map = getUsernameMap();
  if (map[norm] !== userId) {
    map[norm] = userId;
    writeJsonFile(usernameMapFile, map);
  }
}

function findUsernameByUserId(userId: string): string {
  if (!userId || userId.startsWith('guest_')) return '';
  const map = getUsernameMap();
  for (const [uname, uid] of Object.entries(map)) {
    if (uid === userId) return normalizeTgUsername(uname);
  }
  return '';
}

function getUserChats(): Record<string, number | string> {
  return readJsonFile<Record<string, number | string>>(userChatsFile, {});
}

function saveUserChatId(username: string, chatId: number | string) {
  const norm = normalizeTgUsername(username);
  if (!norm || (chatId === undefined || chatId === null)) return;
  const chats = getUserChats();
  if (chats[norm] !== chatId) {
    chats[norm] = chatId;
    writeJsonFile(userChatsFile, chats);
  }
}

interface PendingGrantItem {
  id: string;
  coins: number;
  units: string[];
  createdAt: number;
}

interface PendingGrantRecord {
  coins: number;
  units: string[];
  items?: PendingGrantItem[];
  updatedAt: number;
}

function makeGrantId(): string {
  return `g_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}

function normalizeGrantItems(entry: PendingGrantRecord | undefined): PendingGrantItem[] {
  if (!entry) return [];
  if (Array.isArray(entry.items) && entry.items.length > 0) {
    const clean: PendingGrantItem[] = [];
    for (const rawItem of entry.items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const id =
        typeof rawItem.id === 'string' && /^[a-zA-Z0-9_-]{3,48}$/.test(rawItem.id)
          ? rawItem.id
          : `g_${Math.max(1, Math.floor(rawItem.createdAt || entry.updatedAt || 1)).toString(36)}`;
      const coins =
        typeof rawItem.coins === 'number' && isFinite(rawItem.coins)
          ? Math.min(100_000_000, Math.max(0, Math.floor(rawItem.coins)))
          : 0;
      const units = Array.isArray(rawItem.units)
        ? Array.from(new Set(rawItem.units.filter((u) => typeof u === 'string' && Boolean(UNIT_DISPLAY_NAMES[u]))))
        : [];
      if (coins > 0 || units.length > 0) {
        clean.push({ id, coins, units, createdAt: typeof rawItem.createdAt === 'number' ? rawItem.createdAt : entry.updatedAt || Date.now() });
      }
    }
    return clean;
  }
  const legacyCoins =
    typeof entry.coins === 'number' && isFinite(entry.coins)
      ? Math.min(100_000_000, Math.max(0, Math.floor(entry.coins)))
      : 0;
  const legacyUnits = Array.isArray(entry.units)
    ? Array.from(new Set(entry.units.filter((u) => typeof u === 'string' && Boolean(UNIT_DISPLAY_NAMES[u]))))
    : [];
  if (legacyCoins > 0 || legacyUnits.length > 0) {
    const stamp = Math.max(1, Math.floor(entry.updatedAt || 1));
    return [
      {
        id: `g_${stamp.toString(36)}`,
        coins: legacyCoins,
        units: legacyUnits,
        createdAt: entry.updatedAt || Date.now(),
      },
    ];
  }
  return [];
}

function summarizeGrantItems(items: PendingGrantItem[]): { coins: number; units: string[] } {
  let coins = 0;
  const unitSet = new Set<string>();
  for (const item of items) {
    coins = Math.min(100_000_000, coins + Math.max(0, Math.floor(item.coins)));
    for (const u of item.units) {
      if (UNIT_DISPLAY_NAMES[u]) unitSet.add(u);
    }
  }
  return { coins, units: Array.from(unitSet) };
}

function encodeGrantToken(username: string, items: PendingGrantItem[]): string {
  const norm = normalizeTgUsername(username);
  const safeItems = items.slice(-20);
  if (safeItems.length === 0) return '';
  const payload =
    safeItems.length === 1
      ? {
          v: 1,
          id: safeItems[0].id,
          ...(norm ? { u: norm } : {}),
          c: safeItems[0].coins,
          h: safeItems[0].units,
        }
      : {
          v: 2,
          ...(norm ? { u: norm } : {}),
          g: safeItems.map((it) => ({ id: it.id, c: it.coins, h: it.units })),
        };
  const b64url = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `GIFT1-${b64url}`;
}

function buildAppUrlWithGrant(token?: string): string {
  try {
    const parsed = new URL(APP_URL);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return GITHUB_APP_URL;
    }
    if (token) {
      parsed.searchParams.set('grant', token);
    }
    return parsed.toString();
  } catch {
    return GITHUB_APP_URL;
  }
}

function getPendingGrants(): Record<string, PendingGrantRecord> {
  return readJsonFile<Record<string, PendingGrantRecord>>(pendingGrantsFile, {});
}

function getPendingGrantItemsForUser(username: string): PendingGrantItem[] {
  const norm = normalizeTgUsername(username);
  if (!norm) return [];
  const grants = getPendingGrants();
  return normalizeGrantItems(grants[norm]);
}

function queuePendingGrant(
  username: string,
  coins: number,
  unitIds: string[]
): { item: PendingGrantItem; record: PendingGrantRecord; allItems: PendingGrantItem[] } {
  const norm = normalizeTgUsername(username);
  const grants = getPendingGrants();
  const existingItems = normalizeGrantItems(grants[norm]);
  const newItem: PendingGrantItem = {
    id: makeGrantId(),
    coins: Math.min(100_000_000, Math.max(0, Math.floor(coins))),
    units: Array.from(new Set(unitIds.filter((u) => Boolean(UNIT_DISPLAY_NAMES[u])))),
    createdAt: Date.now(),
  };
  const allItems = [...existingItems, newItem].slice(-25);
  const summary = summarizeGrantItems(allItems);
  const next: PendingGrantRecord = {
    coins: summary.coins,
    units: summary.units,
    items: allItems,
    updatedAt: Date.now(),
  };
  grants[norm] = next;
  writeJsonFile(pendingGrantsFile, grants);
  return { item: newItem, record: next, allItems };
}

function pruneClaimedGrants(username: string, claimedIds: string[]): void {
  const norm = normalizeTgUsername(username);
  if (!norm || claimedIds.length === 0) return;
  const grants = getPendingGrants();
  const existing = grants[norm];
  if (!existing) return;
  const items = normalizeGrantItems(existing);
  const claimedSet = new Set(claimedIds);
  const remaining = items.filter((it) => !claimedSet.has(it.id));
  if (remaining.length === items.length) return;
  if (remaining.length === 0) {
    delete grants[norm];
  } else {
    const summary = summarizeGrantItems(remaining);
    grants[norm] = {
      coins: summary.coins,
      units: summary.units,
      items: remaining,
      updatedAt: existing.updatedAt || Date.now(),
    };
  }
  writeJsonFile(pendingGrantsFile, grants);
}

function claimPendingGrant(
  username: string,
  alreadyClaimedIds: Set<string> = new Set()
): { coins: number; units: string[]; ids: string[] } | null {
  const norm = normalizeTgUsername(username);
  if (!norm) return null;
  const grants = getPendingGrants();
  const entry = grants[norm];
  const allItems = normalizeGrantItems(entry);
  if (allItems.length === 0) return null;
  delete grants[norm];
  writeJsonFile(pendingGrantsFile, grants);

  const unclaimed = allItems.filter((it) => !alreadyClaimedIds.has(it.id));
  if (unclaimed.length === 0) return null;
  const summary = summarizeGrantItems(unclaimed);
  if (summary.coins <= 0 && summary.units.length === 0) return null;
  return {
    coins: summary.coins,
    units: summary.units,
    ids: unclaimed.map((it) => it.id),
  };
}

function formatGrantParts(coins: number, unitIds: string[]): string[] {
  const parts: string[] = [];
  if (coins > 0) {
    parts.push(`🪙 Монеты: +${coins}`);
  }
  if (unitIds.length > 0) {
    parts.push(`🤖 Юниты: ${unitIds.map((id) => UNIT_DISPLAY_NAMES[id] || id).join(', ')}`);
  }
  return parts;
}

function getAdminChatId(): number | string | null {
  const state = readJsonFile<{ chatId?: number | string }>(adminStateFile, {});
  return state.chatId !== undefined && state.chatId !== null ? state.chatId : null;
}

function saveAdminChatId(chatId: number | string) {
  const existing = getAdminChatId();
  if (existing !== chatId) {
    writeJsonFile(adminStateFile, { chatId, updatedAt: Date.now() });
  }
}

interface BasePlayerEntry {
  key: string;
  title: string;
  subline?: string;
  coins: number;
  unitNames: string[];
  tvmanDamage: number;
  tvmanAchievementUnlocked: boolean;
  pendingCoins: number;
  pendingUnits: string[];
  updatedAt: number;
}

function buildBaseReportPage(
  requestedPage: number,
  isAuto: boolean
): { text: string; replyMarkup?: { inline_keyboard: Array<Array<{ text: string; callback_data: string }>> } } {
  const profiles = getProfilesData();
  const coinsData = getCoinsData();
  const usernameMap = getUsernameMap();
  const pendingGrants = getPendingGrants();

  const reverseUserMap: Record<string, string> = {};
  for (const [uname, uid] of Object.entries(usernameMap)) {
    if (uid && !reverseUserMap[uid]) {
      reverseUserMap[uid] = uname;
    }
  }

  const allUserIds = new Set<string>([...Object.keys(profiles), ...Object.keys(coinsData)]);
  const entries: BasePlayerEntry[] = [];
  const seenUsernames = new Set<string>();

  for (const userId of allUserIds) {
    const p = profiles[userId] || {};
    const uname = normalizeTgUsername(p.username || reverseUserMap[userId] || '');
    if (uname) seenUsernames.add(uname);

    const coins = typeof p.coins === 'number' ? p.coins : (coinsData[userId] || 0);
    const unlockedObj: Record<string, boolean> = {
      videotaper: true,
      brute: true,
      ...(p.unlockedChars || {}),
    };
    const unitNames = Object.keys(unlockedObj)
      .filter((k) => Boolean(unlockedObj[k]))
      .map((k) => UNIT_DISPLAY_NAMES[k] || k);

    const pending = uname ? pendingGrants[uname] : undefined;
    const customNick = typeof p.customNickname === 'string' && p.customNickname.trim() ? p.customNickname.trim() : '';

    const title = uname
      ? `@${uname}`
      : customNick
        ? customNick
        : `ID ${userId}`;

    const subParts: string[] = [];
    if (uname && customNick) subParts.push(`Ник: ${customNick}`);
    if (uname || customNick) subParts.push(`ID: ${userId}`);

    entries.push({
      key: userId,
      title,
      subline: subParts.length > 0 ? subParts.join(' · ') : undefined,
      coins,
      unitNames,
      tvmanDamage: typeof p.tvmanDamage === 'number' ? p.tvmanDamage : 0,
      tvmanAchievementUnlocked: Boolean(p.tvmanAchievementUnlocked),
      pendingCoins: pending?.coins || 0,
      pendingUnits: (pending?.units || []).map((id) => UNIT_DISPLAY_NAMES[id] || id),
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : 0,
    });
  }

  // Also include players with pending /give grants who haven't opened the game yet
  for (const [uname, grant] of Object.entries(pendingGrants)) {
    if (seenUsernames.has(uname)) continue;
    if (grant.coins <= 0 && (!grant.units || grant.units.length === 0)) continue;
    entries.push({
      key: `pending:${uname}`,
      title: `@${uname}`,
      subline: 'ожидает первого входа',
      coins: 0,
      unitNames: [UNIT_DISPLAY_NAMES.videotaper, UNIT_DISPLAY_NAMES.brute],
      tvmanDamage: 0,
      tvmanAchievementUnlocked: false,
      pendingCoins: grant.coins || 0,
      pendingUnits: (grant.units || []).map((id) => UNIT_DISPLAY_NAMES[id] || id),
      updatedAt: grant.updatedAt || 0,
    });
  }

  entries.sort((a, b) => {
    if (b.coins !== a.coins) return b.coins - a.coins;
    if (b.unitNames.length !== a.unitNames.length) return b.unitNames.length - a.unitNames.length;
    return b.updatedAt - a.updatedAt;
  });

  if (entries.length === 0) {
    return {
      text: `${isAuto ? '⏰ Автоотчёт (раз в 30 мин)' : '📊 База игроков'}\n\n📭 В базе пока нет сохранённых игроков.`,
    };
  }

  const totalPages = Math.max(1, Math.ceil(entries.length / BASE_PAGE_SIZE));
  const page = Math.max(0, Math.min(totalPages - 1, Math.floor(requestedPage)));
  const startIdx = page * BASE_PAGE_SIZE;
  const slice = entries.slice(startIdx, startIdx + BASE_PAGE_SIZE);

  const lines: string[] = [
    `${isAuto ? '⏰ Автоотчёт (раз в 30 мин)' : '📊 База игроков'}`,
    `Всего игроков: ${entries.length} · Стр. ${page + 1}/${totalPages}`,
    '',
  ];

  slice.forEach((entry, idx) => {
    const num = startIdx + idx + 1;
    lines.push(`${num}. ${entry.title}${entry.subline ? ` (${entry.subline})` : ''}`);
    lines.push(`   🪙 Монеты: ${entry.coins}`);
    lines.push(`   🤖 Юниты (${entry.unitNames.length}): ${entry.unitNames.join(', ')}`);
    if (entry.tvmanAchievementUnlocked || entry.tvmanDamage > 0) {
      lines.push(
        `   🏆 ТВ Мастер: ${entry.tvmanAchievementUnlocked ? '✅ Получено' : `${entry.tvmanDamage}/6500 ур.`}`
      );
    }
    if (entry.pendingCoins > 0 || entry.pendingUnits.length > 0) {
      const pParts: string[] = [];
      if (entry.pendingCoins > 0) pParts.push(`+${entry.pendingCoins}🪙`);
      if (entry.pendingUnits.length > 0) pParts.push(entry.pendingUnits.join(', '));
      lines.push(`   ⏳ В очереди (/give): ${pParts.join(' · ')}`);
    }
    lines.push('');
  });

  const text = lines.join('\n').trim().slice(0, 4000);

  if (totalPages <= 1) {
    return { text };
  }

  const navRow: Array<{ text: string; callback_data: string }> = [];
  if (page > 0) {
    navRow.push({ text: '⬅️ Назад', callback_data: `base_page:${page - 1}` });
  }
  navRow.push({ text: `📄 ${page + 1}/${totalPages}`, callback_data: 'base_noop' });
  if (page < totalPages - 1) {
    navRow.push({ text: 'Вперёд ➡️', callback_data: `base_page:${page + 1}` });
  }

  return {
    text,
    replyMarkup: {
      inline_keyboard: [
        navRow,
        [{ text: '🔄 Обновить', callback_data: `base_page:${page}` }],
      ],
    },
  };
}

async function sendTelegramText(
  chatId: number | string,
  text: string,
  replyMarkup?: { inline_keyboard: Array<Array<{ text: string; callback_data: string }>> }
) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        chat_id: chatId,
        text,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      }),
    });
    const data = await res.json();
    if (!data?.ok) {
      console.warn('[Telegram Bot] sendTelegramText skipped:', data?.error_code, data?.description || 'unknown error');
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[Telegram Bot] Failed to send text:', msg);
  }
}

async function editTelegramMessage(
  chatId: number | string,
  messageId: number,
  text: string,
  replyMarkup?: { inline_keyboard: Array<Array<{ text: string; callback_data: string }>> }
): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageText`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text,
        ...(replyMarkup ? { reply_markup: replyMarkup } : { reply_markup: { inline_keyboard: [] } }),
      }),
    });
    const data = await res.json();
    if (!data?.ok) {
      const desc = String(data?.description || '');
      if (desc.includes('message is not modified')) {
        return true;
      }
      console.warn('[Telegram Bot] editTelegramMessage skipped:', data?.error_code, desc);
      return false;
    }
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[Telegram Bot] Failed to edit message:', msg);
    return false;
  }
}

async function sendTelegramReply(
  chatId: number | string,
  text: string,
  isPrivateChat: boolean,
  targetUrl: string = APP_URL,
  primaryButtonText: string = '🎮 Играть в Skibidi Universe Battle',
  groupStartParam: string = 'play'
): Promise<boolean> {
  const groupDmUrl = !isPrivateChat ? await getBotDmUrl(groupStartParam) : null;
  const canUseWebApp = isPrivateChat && targetUrl.startsWith('https://');
  const buildKeyboard = (includeWebApp: boolean) => {
    if (!isPrivateChat && groupDmUrl) {
      return {
        inline_keyboard: [
          [
            {
              text: primaryButtonText,
              url: groupDmUrl,
            },
          ],
        ],
      };
    }
    return {
      inline_keyboard: [
        ...(includeWebApp
          ? [
              [
                {
                  text: primaryButtonText,
                  web_app: { url: targetUrl },
                },
              ],
            ]
          : []),
        [
          {
            text: includeWebApp ? '🌐 Открыть в браузере' : primaryButtonText,
            url: targetUrl,
          },
        ],
      ],
    };
  };

  const postMessage = async (includeWebApp: boolean) => {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        chat_id: chatId,
        text,
        reply_markup: buildKeyboard(includeWebApp),
      }),
    });
    return res.json();
  };

  try {
    let data = await postMessage(canUseWebApp);
    if (!data?.ok && data?.error_code === 400 && canUseWebApp) {
      // Fallback to standard URL inline button if Telegram rejects web_app button in this context
      data = await postMessage(false);
    }
    if (!data?.ok) {
      console.warn('[Telegram Bot] sendMessage skipped:', data?.error_code, data?.description || 'unknown error');
      return false;
    } else {
      console.log('[Telegram Bot] Response successfully sent to chat', chatId);
      return true;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[Telegram Bot] Failed to send message:', msg);
    return false;
  }
}

async function handleTelegramMessage(message: any) {
  if (!message || !message.chat) return;
  const chatId = message.chat.id;
  const isPrivateChat = message.chat.type === 'private';
  const text = (message.text || '').trim();
  const senderUsername = (message.from?.username || '').trim().toLowerCase();

  if (!text) return;
  console.log(`[Telegram Bot] Message from ${chatId} (${message.from?.username || 'unknown'}): "${text}"`);

  if (senderUsername && message.from?.id) {
    saveUsernameMapping(senderUsername, String(message.from.id));
  }
  if (senderUsername && isPrivateChat) {
    saveUserChatId(senderUsername, chatId);
  }
  if (senderUsername === ADMIN_TG_USERNAME && isPrivateChat) {
    saveAdminChatId(chatId);
  }

  if (/^\/(start|play|game)(?:@\S+)?(?:\s|$)/i.test(text)) {
    const pendingItems = senderUsername ? getPendingGrantItemsForUser(senderUsername) : [];
    if (!isPrivateChat) {
      await sendTelegramReply(
        chatId,
        pendingItems.length > 0
          ? '🎮 Чтобы играть со своего Telegram-аккаунта и забрать награду, перейди в личные сообщения бота по кнопке ниже 👇'
          : '🎮 Чтобы играть со своего Telegram-аккаунта и сохранить прогресс, перейди в личные сообщения бота по кнопке ниже 👇',
        false,
        APP_URL,
        pendingItems.length > 0 ? '🎁 Забрать награду и играть в ЛС' : '📩 Открыть бота в ЛС и играть',
        pendingItems.length > 0 ? 'claim' : 'play'
      );
      return;
    }
    if (pendingItems.length > 0) {
      const summary = summarizeGrantItems(pendingItems);
      const token = encodeGrantToken(senderUsername, pendingItems);
      const grantUrl = buildAppUrlWithGrant(token);
      const parts = formatGrantParts(summary.coins, summary.units);
      await sendTelegramReply(
        chatId,
        `Здравствуй, это меню Skibidi Universe Battle!\n\n🎁 У тебя есть награда от @perezC4el:\n${parts.join('\n')}\n\nНажми кнопку ниже, чтобы забрать её в игре (или вставь код в Настройки → Восст. / Секретный код):\n${token}`,
        true,
        grantUrl,
        '🎁 Забрать награду и играть'
      );
      return;
    }
    await sendTelegramReply(
      chatId,
      'Здравствуй, это меню Skibidi Universe Battle, для начала игры нажми на кнопку',
      true
    );
    return;
  }

  if (/^\/claim(?:@\S+)?(?:\s|$)/i.test(text)) {
    if (!senderUsername) {
      await sendTelegramText(chatId, '❌ У вас не установлен @username в Telegram. Задайте его в настройках Telegram.');
      return;
    }
    const pendingItems = getPendingGrantItemsForUser(senderUsername);
    if (pendingItems.length === 0) {
      await sendTelegramReply(
        chatId,
        '📭 У вас сейчас нет ожидающих наград.',
        isPrivateChat,
        APP_URL,
        isPrivateChat ? '🎮 Играть в Skibidi Universe Battle' : '📩 Открыть бота в ЛС и играть',
        'play'
      );
      return;
    }
    if (!isPrivateChat) {
      await sendTelegramReply(
        chatId,
        '🎁 У вас есть ожидающая награда! Нажмите кнопку ниже, чтобы перейти в личные сообщения бота и забрать её 👇',
        false,
        APP_URL,
        '🎁 Забрать награду в ЛС',
        'claim'
      );
      return;
    }
    const summary = summarizeGrantItems(pendingItems);
    const token = encodeGrantToken(senderUsername, pendingItems);
    const grantUrl = buildAppUrlWithGrant(token);
    const parts = formatGrantParts(summary.coins, summary.units);
    await sendTelegramReply(
      chatId,
      `🎁 Ваша награда от @perezC4el:\n${parts.join('\n')}\n\nНажмите кнопку ниже, чтобы забрать, или введите код в игре (Настройки → Восст. / Секретный код):\n${token}`,
      true,
      grantUrl,
      '🎁 Забрать награду'
    );
    return;
  }

  if (/^\/base(?:@\S+)?(?:\s|$)/i.test(text)) {
    if (senderUsername !== ADMIN_TG_USERNAME) {
      await sendTelegramText(chatId, '⛔ Команда /base доступна только администратору @perezC4el.');
      return;
    }
    const report = buildBaseReportPage(0, false);
    await sendTelegramText(chatId, report.text, report.replyMarkup);
    return;
  }

  if (/^\/give(?:@\S+)?(?:\s|$)/i.test(text)) {
    if (senderUsername !== ADMIN_TG_USERNAME) {
      await sendTelegramText(chatId, '⛔ Команда /give доступна только администратору @perezC4el.');
      return;
    }

    const match = text.match(/^\/give(?:@\S+)?(?:\s+([\s\S]*))?$/i);
    const args = (match?.[1] || '').trim();
    const unitsListText = Object.entries(UNIT_DISPLAY_NAMES)
      .map(([id, name]) => `• ${id} (${name})`)
      .join('\n');

    if (!args || args.toLowerCase() === 'help') {
      await sendTelegramText(
        chatId,
        `📖 Формат команды:\n/give @username <монеты> <юнит1>, <юнит2>, ...\n\nПримеры:\n/give @user 500 titan, tvman\n/give @user 1000\n/give @user 0 Upgrade Titan TV Man, Injured Upgrade Titan TV Man\n\nДоступные юниты:\n${unitsListText}`
      );
      return;
    }

    const userMatch = args.match(/^\(?@?([a-zA-Z0-9_]{3,32})\)?(?:\s+([\s\S]*))?$/);
    if (!userMatch) {
      await sendTelegramText(
        chatId,
        '❌ Укажите корректный @username игрока.\nПример: /give @username 500 titan, tvman'
      );
      return;
    }

    const targetUsername = normalizeTgUsername(userMatch[1]);
    const rest = (userMatch[2] || '').trim();
    if (!targetUsername || !rest) {
      await sendTelegramText(
        chatId,
        '❌ Укажите количество монет и/или юнитов.\nПример: /give @username 500 titan, tvman'
      );
      return;
    }

    let grantCoins = 0;
    let unitsRaw = rest;
    const coinsMatch = rest.match(/^\(?(\d+)\)?(?:[\s,]+([\s\S]*))?$/);
    if (coinsMatch) {
      grantCoins = Math.min(100_000_000, Math.max(0, parseInt(coinsMatch[1], 10) || 0));
      unitsRaw = (coinsMatch[2] || '').trim();
    }

    const rawUnitTokens: string[] = unitsRaw
      ? unitsRaw
          .split(',')
          .map((s: string) => s.replace(/^[\s()]+|[\s()]+$/g, '').trim())
          .filter(Boolean)
      : [];

    const resolvedUnits: string[] = [];
    const unknownUnits: string[] = [];
    for (const token of rawUnitTokens) {
      const unitId = resolveUnitId(token);
      if (unitId) {
        if (!resolvedUnits.includes(unitId)) {
          resolvedUnits.push(unitId);
        }
      } else {
        unknownUnits.push(token);
      }
    }

    if (unknownUnits.length > 0) {
      await sendTelegramText(
        chatId,
        `❌ Неизвестный юнит: ${unknownUnits.join(', ')}\n\nДоступные юниты:\n${unitsListText}`
      );
      return;
    }

    if (grantCoins === 0 && resolvedUnits.length === 0) {
      await sendTelegramText(
        chatId,
        '❌ Нужно указать хотя бы монеты (>0) или хотя бы одного юнита.'
      );
      return;
    }

    const { item, allItems } = queuePendingGrant(targetUsername, grantCoins, resolvedUnits);
    const singleToken = encodeGrantToken(targetUsername, [item]);
    const allToken = encodeGrantToken(targetUsername, allItems);
    const parts = formatGrantParts(grantCoins, resolvedUnits);

    let dmSent = false;
    const targetChatId = getUserChats()[targetUsername];
    if (targetChatId !== undefined && targetChatId !== null) {
      const dmUrl = buildAppUrlWithGrant(allToken);
      dmSent = await sendTelegramReply(
        targetChatId,
        `🎁 Вам выдана награда от @perezC4el!\n${parts.join('\n')}\n\nНажмите кнопку ниже, чтобы забрать в игре (или введите код в Настройки → Восст. / Секретный код):\n${singleToken}`,
        true,
        dmUrl,
        '🎁 Забрать награду'
      );
    }

    await sendTelegramText(
      chatId,
      `✅ Выдано игроку @${targetUsername}:\n${parts.join('\n')}\n\n${
        dmSent
          ? '📩 Игроку отправлена кнопка «Забрать награду» прямо в ЛС!'
          : '⏳ Игрок получит кнопку «Забрать награду», как только напишет боту /start или /claim (либо на сервере при входе в игру).'
      }\n\n🔑 Одноразовый код (можно переслать игроку, вводится в Настройки → Восст. или в Секретный код):\n${singleToken}`
    );
  }
}

async function answerCallback(callbackQueryId: string, text?: string, showAlert: boolean = false) {
  try {
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        ...(text ? { text, show_alert: showAlert } : {}),
      }),
    });
  } catch {
    // Ignore transient callback answer failures
  }
}

async function handleCallbackQuery(callbackQuery: any) {
  if (!callbackQuery?.id) return;
  const data = String(callbackQuery.data || '');
  const senderUsername = (callbackQuery.from?.username || '').trim().toLowerCase();
  const chatId = callbackQuery.message?.chat?.id;
  const messageId = callbackQuery.message?.message_id;
  const isPrivate = callbackQuery.message?.chat?.type === 'private';

  if (senderUsername && callbackQuery.from?.id) {
    saveUsernameMapping(senderUsername, String(callbackQuery.from.id));
  }
  if (senderUsername && isPrivate && chatId) {
    saveUserChatId(senderUsername, chatId);
  }
  if (senderUsername === ADMIN_TG_USERNAME && isPrivate && chatId) {
    saveAdminChatId(chatId);
  }

  if (data === 'base_noop') {
    await answerCallback(callbackQuery.id);
    return;
  }

  if (data.startsWith('base_page:')) {
    if (senderUsername !== ADMIN_TG_USERNAME) {
      await answerCallback(callbackQuery.id, '⛔ Доступно только @perezC4el', true);
      return;
    }
    const pageNum = parseInt(data.slice('base_page:'.length), 10);
    const safePage = isNaN(pageNum) ? 0 : pageNum;
    const report = buildBaseReportPage(safePage, false);
    if (chatId && typeof messageId === 'number') {
      const edited = await editTelegramMessage(chatId, messageId, report.text, report.replyMarkup);
      if (!edited) {
        await sendTelegramText(chatId, report.text, report.replyMarkup);
      }
    }
    await answerCallback(callbackQuery.id);
    return;
  }

  await answerCallback(callbackQuery.id);
}

let autoReportInterval: ReturnType<typeof setInterval> | null = null;

async function startTelegramPolling() {
  if (isPollingRunning) return;
  if (!BOT_TOKEN) {
    console.warn('[Telegram Bot] TELEGRAM_BOT_TOKEN not set; polling disabled.');
    return;
  }
  isPollingRunning = true;

  if (!autoReportInterval) {
    autoReportInterval = setInterval(async () => {
      try {
        const adminChatId = getAdminChatId();
        if (!adminChatId) return;
        const report = buildBaseReportPage(0, true);
        await sendTelegramText(adminChatId, report.text, report.replyMarkup);
      } catch (err) {
        console.warn('[Telegram Bot] Auto report error:', err);
      }
    }, AUTO_REPORT_INTERVAL_MS);
  }

  console.log('[Telegram Bot] Initializing bot polling mode...');
  await ensureBotUsername();

  // Delete any existing webhook so getUpdates polling works without conflicts
  try {
    const delRes = await fetch(
      `https://api.telegram.org/bot${BOT_TOKEN}/deleteWebhook?drop_pending_updates=false`,
      { signal: AbortSignal.timeout(10000) }
    );
    const delData = await delRes.json();
    console.log('[Telegram Bot] Webhook removal result:', delData);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[Telegram Bot] Webhook removal warning:', msg);
  }

  console.log('[Telegram Bot] Starting continuous getUpdates polling loop...');

  let backoffMs = 2000;

  while (true) {
    try {
      const url = `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${lastUpdateId + 1}&timeout=15`;
      const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
      const data = await res.json();

      if (data && data.ok && Array.isArray(data.result)) {
        backoffMs = 2000;
        for (const update of data.result) {
          if (update.update_id >= lastUpdateId) {
            lastUpdateId = update.update_id;
          }
          if (update.message) {
            await handleTelegramMessage(update.message);
          } else if (update.callback_query) {
            await handleCallbackQuery(update.callback_query);
          }
        }
      } else if (!data?.ok) {
        console.warn('[Telegram Bot] getUpdates non-ok:', data?.error_code, data?.description || '');
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        backoffMs = Math.min(30000, backoffMs * 2);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Telegram Bot] Polling reconnect in ${backoffMs / 1000}s:`, msg);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
      backoffMs = Math.min(30000, backoffMs * 2);
    }
  }
}

function ensureRestoredPlayersSeeded() {
  try {
    const profiles = getProfilesData();
    const coinsData = getCoinsData();
    const grants = getPendingGrants();
    const umap = getUsernameMap();
    const now = Date.now();
    let profilesChanged = false;
    let coinsChanged = false;
    let grantsChanged = false;
    let umapChanged = false;

    const knownMappings: Record<string, string> = {
      zloi_pepsi: '8808947279',
      titanspeakermanglather: '7866097644',
      gamework4352: '7910235821',
    };
    for (const [uname, uid] of Object.entries(knownMappings)) {
      if (!umap[uname]) {
        umap[uname] = uid;
        umapChanged = true;
      }
    }

    // 1. guest_vlpr59zipjz — minimum floor snapshot: 100300 coins + all 10 units
    const guestId = 'guest_vlpr59zipjz';
    const guestGrantId = 'restore_20261205_guest_vlpr59zipjz';
    const allUnits: Record<string, boolean> = {
      videotaper: true,
      brute: true,
      titan: true,
      injured_titan: true,
      pcman: true,
      executioner: true,
      tvman: true,
      speakerman: true,
      injured_tvman: true,
      clockman: true,
    };
    const existingGuest = profiles[guestId];
    const guestClaimed = new Set<string>(sanitizeGrantIds(existingGuest?.claimedGrantIds));
    if (!guestClaimed.has(guestGrantId)) {
      const nextCoins = Math.max(existingGuest?.coins || 0, coinsData[guestId] || 0, 100300);
      guestClaimed.add(guestGrantId);
      profiles[guestId] = {
        userId: guestId,
        coins: nextCoins,
        unlockedChars: { ...(existingGuest?.unlockedChars || {}), ...allUnits },
        tvmanDamage: existingGuest?.tvmanDamage || 0,
        juggernautKilledByTvman: Boolean(existingGuest?.juggernautKilledByTvman),
        tvmanAchievementUnlocked: Boolean(existingGuest?.tvmanAchievementUnlocked),
        titanDamage: existingGuest?.titanDamage || 0,
        juggernautKilledByTitan: Boolean(existingGuest?.juggernautKilledByTitan),
        titanAchievementUnlocked: Boolean(existingGuest?.titanAchievementUnlocked),
        playtimeSeconds: Math.max(existingGuest?.playtimeSeconds || 0, 783),
        claimedGrantIds: sanitizeGrantIds(Array.from(guestClaimed)),
        updatedAt: Math.max(existingGuest?.updatedAt || 0, now),
      };
      coinsData[guestId] = nextCoins;
      profilesChanged = true;
      coinsChanged = true;
    }

    // 2. Pending /give recovery grants (strictly deduplicated by stable grant ID)
    const recoveryGrants: Array<{
      username: string;
      userId: string;
      id: string;
      coins: number;
      units: string[];
    }> = [
      {
        username: 'zloi_pepsi',
        userId: '8808947279',
        id: 'restore_20261205_zloi_pepsi',
        coins: 2310,
        units: ['titan', 'speakerman', 'pcman', 'executioner'],
      },
      {
        username: 'titanspeakermanglather',
        userId: '7866097644',
        id: 'restore_20261205_titanspeakermanglather',
        coins: 20880,
        units: ['speakerman', 'titan', 'tvman', 'executioner', 'pcman'],
      },
      {
        username: 'gamework4352',
        userId: '7910235821',
        id: 'g_mxaazpdw_96e161',
        coins: 12880,
        units: ['speakerman', 'titan', 'tvman', 'executioner', 'pcman'],
      },
    ];

    for (const rec of recoveryGrants) {
      const targetProfile = profiles[rec.userId];
      const alreadyClaimed = sanitizeGrantIds(targetProfile?.claimedGrantIds).includes(rec.id);
      if (alreadyClaimed) continue;

      const currentItems = normalizeGrantItems(grants[rec.username]);
      if (currentItems.some((item) => item.id === rec.id)) continue;

      const nextItems: PendingGrantItem[] = [
        ...currentItems,
        {
          id: rec.id,
          coins: rec.coins,
          units: rec.units.filter((u) => Boolean(UNIT_DISPLAY_NAMES[u])),
          createdAt: now,
        },
      ].slice(-25);
      const summary = summarizeGrantItems(nextItems);
      grants[rec.username] = {
        coins: summary.coins,
        units: summary.units,
        items: nextItems,
        updatedAt: now,
      };
      grantsChanged = true;
    }

    if (umapChanged) writeJsonFile(usernameMapFile, umap);
    if (profilesChanged) saveProfilesData(profiles);
    if (coinsChanged) saveCoinsData(coinsData);
    if (grantsChanged) writeJsonFile(pendingGrantsFile, grants);
  } catch (err) {
    console.warn('[Server] Failed to seed restored players:', err);
  }
}

async function startServer() {
  ensureRestoredPlayersSeeded();
  const app = express();
  const defaultJsonParser = express.json({ limit: '100kb' });
  app.use((req, res, next) => {
    if (req.path === '/api/admin/server-restore') return next();
    return defaultJsonParser(req, res, next);
  });

  const allowedOrigins = new Set<string>(['https://stanislavmirosnikov8-ui.github.io']);
  try {
    allowedOrigins.add(new URL(APP_URL).origin);
  } catch {}

  app.use('/api', (req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const host = typeof req.headers.host === 'string' ? req.headers.host : '';
    const isSameHost =
      Boolean(origin) &&
      Boolean(host) &&
      (origin === `https://${host}` || origin === `http://${host}`);
    if (origin && (allowedOrigins.has(origin) || isSameHost)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  const requireVerifiedAdmin: express.RequestHandler = async (req, res, next) => {
    const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Authorization token' });
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length > 8192) {
      return res.status(401).json({ error: 'Invalid Authorization token' });
    }
    try {
      const decoded = await firebaseAdminAuth.verifyIdToken(token);
      if (!decoded.email_verified || decoded.email !== ADMIN_FIREBASE_EMAIL) {
        return res.status(403).json({ error: 'Forbidden: verified admin required' });
      }
      next();
    } catch {
      return res.status(401).json({ error: 'Unauthorized: token verification failed' });
    }
  };

  const clampServerInt = (val: unknown, max: number = 1_000_000_000): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
    return Math.max(0, Math.min(max, Math.floor(val)));
  };

  const sanitizeServerUnlocked = (raw: unknown): Record<string, boolean> => {
    const out: Record<string, boolean> = { videotaper: true, brute: true };
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
        if (!FORBIDDEN_KEYS.has(k) && v === true && Boolean(UNIT_DISPLAY_NAMES[k])) {
          out[k] = true;
        }
      }
    }
    return out;
  };

  const buildServerBackupPayload = () => {
    const rawProfiles = getProfilesData();
    const rawCoins = getCoinsData();
    const rawGrants = getPendingGrants();
    const rawUmap = getUsernameMap();

    const profiles: Record<string, any> = {};
    const allIds = new Set<string>([...Object.keys(rawProfiles), ...Object.keys(rawCoins)]);
    for (const uid of Array.from(allIds).sort()) {
      if (FORBIDDEN_KEYS.has(uid) || !isSafeUserId(uid)) continue;
      const p = rawProfiles[uid] && typeof rawProfiles[uid] === 'object' ? rawProfiles[uid] : {};
      const coins = Math.max(clampServerInt(p.coins), clampServerInt(rawCoins[uid]));
      const unlockedChars = sanitizeServerUnlocked(p.unlockedChars);
      const playtimeSeconds = clampServerInt(p.playtimeSeconds);
      const tvmanDamage = clampServerInt(p.tvmanDamage);
      const titanDamage = clampServerInt(p.titanDamage);
      const speakermanDamage = clampServerInt(p.speakermanDamage);
      const scientistKilledByTitan = clampServerInt(p.scientistKilledByTitan, 1_000_000);
      const scientistKilledByTvman = clampServerInt(p.scientistKilledByTvman, 1_000_000);
      const gman4KilledAny = clampServerInt(p.gman4KilledAny, 1_000_000);
      const scientistKilledAny = clampServerInt(p.scientistKilledAny, 1_000_000);
      const skullKilledAny = clampServerInt(p.skullKilledAny, 1_000_000);
      const claimedGrantIds = sanitizeGrantIds(p.claimedGrantIds).sort();
      const customNickname =
        typeof p.customNickname === 'string' && p.customNickname.trim()
          ? p.customNickname.trim().slice(0, 20)
          : undefined;
      const username = normalizeTgUsername(typeof p.username === 'string' ? p.username : '');
      profiles[uid] = {
        userId: uid,
        coins,
        unlockedChars,
        ...(customNickname ? { customNickname } : {}),
        ...(username ? { username } : {}),
        tvmanDamage,
        juggernautKilledByTvman: Boolean(p.juggernautKilledByTvman),
        tvmanAchievementUnlocked: Boolean(p.tvmanAchievementUnlocked),
        titanDamage,
        juggernautKilledByTitan: Boolean(p.juggernautKilledByTitan),
        titanAchievementUnlocked: Boolean(p.titanAchievementUnlocked),
        speakermanDamage,
        scientistKilledByTitan,
        scientistKilledByTvman,
        gman4KilledAny,
        speakermanAchievementUnlocked: Boolean(p.speakermanAchievementUnlocked),
        scientistKilledAny,
        skullKilledAny,
        mafiaAchievementUnlocked: Boolean(p.mafiaAchievementUnlocked),
        playtimeSeconds,
        claimedGrantIds,
        updatedAt: clampServerInt(p.updatedAt, Number.MAX_SAFE_INTEGER),
      };
    }

    const pendingGrants: Record<string, PendingGrantRecord> = {};
    let pendingGrantCount = 0;
    for (const rawKey of Object.keys(rawGrants).sort()) {
      if (FORBIDDEN_KEYS.has(rawKey)) continue;
      const norm = normalizeTgUsername(rawKey);
      if (!norm) continue;
      const items = normalizeGrantItems(rawGrants[rawKey]).slice(-25);
      if (items.length === 0) continue;
      const summary = summarizeGrantItems(items);
      pendingGrants[norm] = {
        coins: summary.coins,
        units: summary.units.sort(),
        items,
        updatedAt: clampServerInt(rawGrants[rawKey]?.updatedAt, Number.MAX_SAFE_INTEGER),
      };
      pendingGrantCount += items.length;
    }

    const usernameMap: Record<string, string> = {};
    for (const rawKey of Object.keys(rawUmap).sort()) {
      if (FORBIDDEN_KEYS.has(rawKey)) continue;
      const norm = normalizeTgUsername(rawKey);
      const mappedId = typeof rawUmap[rawKey] === 'string' ? rawUmap[rawKey].trim() : '';
      if (norm && mappedId && !mappedId.startsWith('guest_') && isSafeUserId(mappedId)) {
        usernameMap[norm] = mappedId;
      }
    }

    const snapshotObj = {
      version: 1,
      profiles,
      pendingGrants,
      usernameMap,
    };
    const payloadJson = JSON.stringify(snapshotObj);
    const payloadHash = crypto.createHash('sha256').update(payloadJson).digest('hex');

    return {
      payloadJson,
      payloadHash,
      playerCount: Object.keys(profiles).length,
      pendingGrantCount,
      tooLarge: payloadJson.length > MAX_BACKUP_PAYLOAD_CHARS,
    };
  };

  // Verified admin endpoint: export compact single-document server snapshot for 1-write Firestore backup
  app.get('/api/admin/server-backup', requireVerifiedAdmin, (_req, res) => {
    const snap = buildServerBackupPayload();
    if (snap.tooLarge) {
      return res.status(413).json({
        error: 'Снимок базы превышает лимит одного документа Firestore (400 КБ).',
        playerCount: snap.playerCount,
        pendingGrantCount: snap.pendingGrantCount,
      });
    }
    res.json({
      payloadJson: snap.payloadJson,
      payloadHash: snap.payloadHash,
      playerCount: snap.playerCount,
      pendingGrantCount: snap.pendingGrantCount,
    });
  });

  // Verified admin endpoint: non-destructively merge a Firestore server backup into local server state
  app.post(
    '/api/admin/server-restore',
    express.json({ limit: '512kb' }),
    requireVerifiedAdmin,
    (req, res) => {
      const payloadJson = typeof req.body?.payloadJson === 'string' ? req.body.payloadJson : '';
      if (!payloadJson || payloadJson.length < 2 || payloadJson.length > 400_000) {
        return res.status(400).json({ error: 'Некорректный размер резервной копии.' });
      }
      let parsed: any;
      try {
        parsed = JSON.parse(payloadJson);
      } catch {
        return res.status(400).json({ error: 'Не удалось разобрать JSON резервной копии.' });
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.version !== 1) {
        return res.status(400).json({ error: 'Неподдерживаемая версия резервной копии.' });
      }

      const profiles = getProfilesData();
      const coinsData = getCoinsData();
      const grants = getPendingGrants();
      const umap = getUsernameMap();

      let umapChanged = false;
      let profilesChanged = false;
      let coinsChanged = false;
      let grantsChanged = false;
      let addedPlayers = 0;
      let updatedPlayers = 0;
      let addedGrants = 0;

      // 1. Merge usernameMap
      if (parsed.usernameMap && typeof parsed.usernameMap === 'object' && !Array.isArray(parsed.usernameMap)) {
        for (const [rawUname, rawUid] of Object.entries(parsed.usernameMap as Record<string, unknown>)) {
          if (FORBIDDEN_KEYS.has(rawUname)) continue;
          const norm = normalizeTgUsername(rawUname);
          const uid = typeof rawUid === 'string' ? rawUid.trim() : '';
          if (norm && uid && !uid.startsWith('guest_') && isSafeUserId(uid) && !umap[norm]) {
            umap[norm] = uid;
            umapChanged = true;
          }
        }
      }

      // 2. Non-destructively merge player profiles (keep max stats, union unlocked chars & claimedGrantIds)
      if (parsed.profiles && typeof parsed.profiles === 'object' && !Array.isArray(parsed.profiles)) {
        for (const [uid, rawIncoming] of Object.entries(parsed.profiles as Record<string, unknown>)) {
          if (FORBIDDEN_KEYS.has(uid) || !isSafeUserId(uid)) continue;
          if (!rawIncoming || typeof rawIncoming !== 'object' || Array.isArray(rawIncoming)) continue;
          const inc = rawIncoming as Record<string, unknown>;
          const cur = profiles[uid];
          const incUnlocked = sanitizeServerUnlocked(inc.unlockedChars);
          const curUnlocked = sanitizeServerUnlocked(cur?.unlockedChars);
          const mergedUnlocked: Record<string, boolean> = { ...curUnlocked, ...incUnlocked };

          const incCoins = clampServerInt(inc.coins);
          const curCoins = Math.max(clampServerInt(cur?.coins), clampServerInt(coinsData[uid]));
          const mergedCoins = Math.max(curCoins, incCoins);

          const incPlaytime = clampServerInt(inc.playtimeSeconds);
          const curPlaytime = clampServerInt(cur?.playtimeSeconds);
          const mergedPlaytime = Math.max(curPlaytime, incPlaytime);
          if (mergedPlaytime >= 3600) {
            mergedUnlocked.clockman = true;
          }

          const mergedTvDmg = Math.max(clampServerInt(cur?.tvmanDamage), clampServerInt(inc.tvmanDamage));
          const mergedTitanDmg = Math.max(clampServerInt(cur?.titanDamage), clampServerInt(inc.titanDamage));
          const mergedSpeakerDmg = Math.max(clampServerInt(cur?.speakermanDamage), clampServerInt(inc.speakermanDamage));
          const mergedSciTitan = Math.max(
            clampServerInt(cur?.scientistKilledByTitan, 1_000_000),
            clampServerInt(inc.scientistKilledByTitan, 1_000_000)
          );
          const mergedSciTv = Math.max(
            clampServerInt(cur?.scientistKilledByTvman, 1_000_000),
            clampServerInt(inc.scientistKilledByTvman, 1_000_000)
          );
          const mergedGman4Any = Math.max(
            clampServerInt(cur?.gman4KilledAny, 1_000_000),
            clampServerInt(inc.gman4KilledAny, 1_000_000)
          );
          const mergedSciAny = Math.max(
            clampServerInt(cur?.scientistKilledAny, 1_000_000),
            clampServerInt(inc.scientistKilledAny, 1_000_000)
          );
          const mergedSkullAny = Math.max(
            clampServerInt(cur?.skullKilledAny, 1_000_000),
            clampServerInt(inc.skullKilledAny, 1_000_000)
          );
          const mergedMafiaAch = Boolean(
            cur?.mafiaAchievementUnlocked ||
              inc.mafiaAchievementUnlocked ||
              (mergedUnlocked.executioner && mergedSciAny >= 2 && mergedSkullAny >= 5)
          );
          if (mergedMafiaAch) {
            mergedUnlocked.mafia = true;
          }
          const mergedClaimed = sanitizeGrantIds([
            ...sanitizeGrantIds(cur?.claimedGrantIds),
            ...sanitizeGrantIds(inc.claimedGrantIds),
          ]);

          const incNick =
            typeof inc.customNickname === 'string' && inc.customNickname.trim()
              ? inc.customNickname.trim().slice(0, 20)
              : undefined;
          const curNick =
            typeof cur?.customNickname === 'string' && cur.customNickname.trim()
              ? cur.customNickname.trim().slice(0, 20)
              : undefined;
          const incUpdated = clampServerInt(inc.updatedAt, Number.MAX_SAFE_INTEGER);
          const curUpdated = clampServerInt(cur?.updatedAt, Number.MAX_SAFE_INTEGER);
          const mergedNick =
            curNick && incNick ? (incUpdated > curUpdated ? incNick : curNick) : curNick || incNick;

          const incUname = normalizeTgUsername(typeof inc.username === 'string' ? inc.username : '');
          const curUname = normalizeTgUsername(typeof cur?.username === 'string' ? cur.username : '');
          const mergedUname = curUname || incUname;
          if (mergedUname && !uid.startsWith('guest_') && !umap[mergedUname]) {
            umap[mergedUname] = uid;
            umapChanged = true;
          }

          const nextProfile = {
            userId: uid,
            coins: mergedCoins,
            unlockedChars: mergedUnlocked,
            ...(mergedNick ? { customNickname: mergedNick } : {}),
            ...(mergedUname ? { username: mergedUname } : {}),
            tvmanDamage: mergedTvDmg,
            juggernautKilledByTvman: Boolean(cur?.juggernautKilledByTvman || inc.juggernautKilledByTvman),
            tvmanAchievementUnlocked: Boolean(cur?.tvmanAchievementUnlocked || inc.tvmanAchievementUnlocked),
            titanDamage: mergedTitanDmg,
            juggernautKilledByTitan: Boolean(cur?.juggernautKilledByTitan || inc.juggernautKilledByTitan),
            titanAchievementUnlocked: Boolean(cur?.titanAchievementUnlocked || inc.titanAchievementUnlocked),
            speakermanDamage: mergedSpeakerDmg,
            scientistKilledByTitan: mergedSciTitan,
            scientistKilledByTvman: mergedSciTv,
            gman4KilledAny: mergedGman4Any,
            speakermanAchievementUnlocked: Boolean(
              cur?.speakermanAchievementUnlocked ||
                inc.speakermanAchievementUnlocked ||
                (mergedSciTitan >= 2 && mergedSciTv >= 5 && mergedGman4Any >= 5 && mergedSpeakerDmg >= 10000)
            ),
            scientistKilledAny: mergedSciAny,
            skullKilledAny: mergedSkullAny,
            mafiaAchievementUnlocked: mergedMafiaAch,
            playtimeSeconds: mergedPlaytime,
            claimedGrantIds: mergedClaimed,
            updatedAt: Math.max(curUpdated, incUpdated),
          };

          if (!cur) {
            profiles[uid] = nextProfile;
            addedPlayers++;
            profilesChanged = true;
          } else {
            const changed =
              nextProfile.coins !== clampServerInt(cur.coins) ||
              nextProfile.playtimeSeconds !== curPlaytime ||
              nextProfile.tvmanDamage !== clampServerInt(cur.tvmanDamage) ||
              nextProfile.titanDamage !== clampServerInt(cur.titanDamage) ||
              nextProfile.speakermanDamage !== clampServerInt(cur.speakermanDamage) ||
              nextProfile.scientistKilledByTitan !== clampServerInt(cur.scientistKilledByTitan, 1_000_000) ||
              nextProfile.scientistKilledByTvman !== clampServerInt(cur.scientistKilledByTvman, 1_000_000) ||
              nextProfile.gman4KilledAny !== clampServerInt(cur.gman4KilledAny, 1_000_000) ||
              nextProfile.scientistKilledAny !== clampServerInt(cur.scientistKilledAny, 1_000_000) ||
              nextProfile.skullKilledAny !== clampServerInt(cur.skullKilledAny, 1_000_000) ||
              Object.keys(nextProfile.unlockedChars).length !== Object.keys(curUnlocked).length ||
              nextProfile.claimedGrantIds.length !== sanitizeGrantIds(cur.claimedGrantIds).length ||
              nextProfile.customNickname !== curNick ||
              nextProfile.juggernautKilledByTvman !== Boolean(cur.juggernautKilledByTvman) ||
              nextProfile.tvmanAchievementUnlocked !== Boolean(cur.tvmanAchievementUnlocked) ||
              nextProfile.juggernautKilledByTitan !== Boolean(cur.juggernautKilledByTitan) ||
              nextProfile.titanAchievementUnlocked !== Boolean(cur.titanAchievementUnlocked) ||
              nextProfile.speakermanAchievementUnlocked !== Boolean(cur.speakermanAchievementUnlocked) ||
              nextProfile.mafiaAchievementUnlocked !== Boolean(cur.mafiaAchievementUnlocked);
            if (changed) {
              profiles[uid] = nextProfile;
              updatedPlayers++;
              profilesChanged = true;
            }
          }

          if (coinsData[uid] !== mergedCoins) {
            coinsData[uid] = mergedCoins;
            coinsChanged = true;
          }
        }
      }

      // 3. Non-destructively merge pending /give grants (skip already queued or already claimed!)
      if (parsed.pendingGrants && typeof parsed.pendingGrants === 'object' && !Array.isArray(parsed.pendingGrants)) {
        for (const [rawUname, rawEntry] of Object.entries(parsed.pendingGrants as Record<string, unknown>)) {
          if (FORBIDDEN_KEYS.has(rawUname)) continue;
          const norm = normalizeTgUsername(rawUname);
          if (!norm || !rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) continue;
          const incomingItems = normalizeGrantItems(rawEntry as PendingGrantRecord);
          if (incomingItems.length === 0) continue;

          const mappedUid = umap[norm];
          const claimedSet = new Set<string>(
            mappedUid && profiles[mappedUid] ? sanitizeGrantIds(profiles[mappedUid].claimedGrantIds) : []
          );
          const currentItems = normalizeGrantItems(grants[norm]);
          const existingIds = new Set<string>(currentItems.map((it) => it.id));

          const toAdd = incomingItems.filter((it) => !existingIds.has(it.id) && !claimedSet.has(it.id));
          if (toAdd.length === 0) continue;

          const mergedItems = [...currentItems, ...toAdd].slice(-25);
          const summary = summarizeGrantItems(mergedItems);
          grants[norm] = {
            coins: summary.coins,
            units: summary.units,
            items: mergedItems,
            updatedAt: Date.now(),
          };
          addedGrants += toAdd.length;
          grantsChanged = true;
        }
      }

      if (umapChanged) writeJsonFile(usernameMapFile, umap);
      if (profilesChanged) saveProfilesData(profiles);
      if (coinsChanged) saveCoinsData(coinsData);
      if (grantsChanged) writeJsonFile(pendingGrantsFile, grants);

      const postSnap = buildServerBackupPayload();
      res.json({
        ok: true,
        addedPlayers,
        updatedPlayers,
        addedGrants,
        totalPlayers: postSnap.playerCount,
        totalPendingGrants: postSnap.pendingGrantCount,
        payloadHash: postSnap.payloadHash,
      });
    }
  );

  const PORT = Number(process.env.PORT) || 3000;

  // Status endpoint to check bot and server health
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      botActive: isPollingRunning,
      lastUpdateId,
      appUrl: APP_URL,
    });
  });

  app.get('/api/coins/:userId', (req, res) => {
    const userId = String(req.params.userId || '').trim();
    if (!userId) return res.status(400).json({ error: 'Missing userId' });
    const data = getCoinsData();
    res.json({ userId, coins: data[userId] || 0 });
  });

  app.post('/api/coins/:userId/add', (req, res) => {
    const userId = String(req.params.userId || '').trim();
    const amount = Number(req.body?.amount ?? 1);
    if (!userId) return res.status(400).json({ error: 'Missing userId' });
    const data = getCoinsData();
    const nextAmount = Math.max(0, (data[userId] || 0) + (isNaN(amount) ? 1 : amount));
    data[userId] = nextAmount;
    saveCoinsData(data);

    // Also update profiles
    const profiles = getProfilesData();
    const profile = profiles[userId] || { userId, coins: nextAmount, unlockedChars: { videotaper: true, brute: true } };
    profile.coins = nextAmount;
    profiles[userId] = profile;
    saveProfilesData(profiles);

    res.json({ userId, coins: nextAmount });
  });

  app.get('/api/profile/:userId', (req, res) => {
    const userId = String(req.params.userId || '').trim();
    if (!userId || !isSafeUserId(userId)) return res.status(400).json({ error: 'Invalid userId' });

    const profiles = getProfilesData();
    const coinsData = getCoinsData();
    const profile = profiles[userId] || {
      userId,
      coins: coinsData[userId] || 0,
      unlockedChars: { videotaper: true, brute: true },
      tvmanDamage: 0,
      juggernautKilledByTvman: false,
      tvmanAchievementUnlocked: false,
      titanDamage: 0,
      juggernautKilledByTitan: false,
      titanAchievementUnlocked: false,
      speakermanDamage: 0,
      scientistKilledByTitan: 0,
      scientistKilledByTvman: 0,
      gman4KilledAny: 0,
      speakermanAchievementUnlocked: false,
      scientistKilledAny: 0,
      skullKilledAny: 0,
      mafiaAchievementUnlocked: false,
      playtimeSeconds: 0,
      claimedGrantIds: [],
      updatedAt: 0,
    };

    const rawUsername = typeof req.query.username === 'string' ? req.query.username : '';
    const queryUsername = normalizeTgUsername(rawUsername);
    if (queryUsername) {
      saveUsernameMapping(queryUsername, userId);
    }
    const normUsername =
      queryUsername ||
      normalizeTgUsername(profile.username || '') ||
      findUsernameByUserId(userId);

    if (coinsData[userId] !== undefined && (profile.coins === undefined || (profile.updatedAt === 0 && profile.coins < coinsData[userId]))) {
      profile.coins = coinsData[userId];
    }
    if (typeof profile.playtimeSeconds === 'number' && profile.playtimeSeconds >= 3600) {
      profile.unlockedChars = {
        videotaper: true,
        brute: true,
        ...(profile.unlockedChars || {}),
        clockman: true,
      };
    }

    const existingClaimed = new Set<string>(sanitizeGrantIds(profile.claimedGrantIds));
    let claimedGrant: { coins: number; units: string[]; ids: string[] } | null = null;
    if (normUsername) {
      const grant = claimPendingGrant(normUsername, existingClaimed);
      if (grant) {
        claimedGrant = grant;
        profile.coins = Math.min(1_000_000_000, Math.max(0, (profile.coins || 0) + grant.coins));
        profile.unlockedChars = {
          videotaper: true,
          brute: true,
          ...(profile.unlockedChars || {}),
        };
        for (const unitId of grant.units) {
          if (UNIT_DISPLAY_NAMES[unitId]) {
            profile.unlockedChars[unitId] = true;
          }
        }
        profile.claimedGrantIds = sanitizeGrantIds([...existingClaimed, ...grant.ids]);
        profile.username = normUsername;
        profile.updatedAt = Date.now();
        profiles[userId] = profile;
        saveProfilesData(profiles);

        coinsData[userId] = profile.coins;
        saveCoinsData(coinsData);
      }
    }

    res.json({
      ...profile,
      ...(claimedGrant ? { claimedGrant } : {}),
    });
  });

  app.post('/api/profile/:userId', (req, res) => {
    const userId = String(req.params.userId || '').trim();
    if (!userId || !isSafeUserId(userId)) return res.status(400).json({ error: 'Invalid userId' });

    const incoming = req.body && typeof req.body === 'object' ? req.body : {};
    const normUsername = normalizeTgUsername(incoming.username || '');
    if (normUsername) {
      saveUsernameMapping(normUsername, userId);
    }

    const profiles = getProfilesData();
    const existing = profiles[userId] || {
      userId,
      coins: getCoinsData()[userId] || 0,
      unlockedChars: { videotaper: true, brute: true },
      tvmanDamage: 0,
      juggernautKilledByTvman: false,
      tvmanAchievementUnlocked: false,
      titanDamage: 0,
      juggernautKilledByTitan: false,
      titanAchievementUnlocked: false,
      speakermanDamage: 0,
      scientistKilledByTitan: 0,
      scientistKilledByTvman: 0,
      gman4KilledAny: 0,
      speakermanAchievementUnlocked: false,
      scientistKilledAny: 0,
      skullKilledAny: 0,
      mafiaAchievementUnlocked: false,
      playtimeSeconds: 0,
      claimedGrantIds: [],
      updatedAt: 0,
    };

    const incomingUpdatedAt = typeof incoming.updatedAt === 'number' && isFinite(incoming.updatedAt) ? incoming.updatedAt : Date.now();
    const existingUpdatedAt = typeof existing.updatedAt === 'number' && isFinite(existing.updatedAt) ? existing.updatedAt : 0;
    const allowOverwriteCoins = Boolean(incoming.forceSync) || incomingUpdatedAt >= existingUpdatedAt;

    const boundedIncomingCoins =
      typeof incoming.coins === 'number' && isFinite(incoming.coins) && incoming.coins >= 0
        ? Math.min(1_000_000_000, Math.floor(incoming.coins))
        : null;

    const nextCoins =
      boundedIncomingCoins !== null
        ? allowOverwriteCoins
          ? boundedIncomingCoins
          : Math.max(existing.coins || 0, boundedIncomingCoins)
        : existing.coins || 0;

    const nextTvmanDamage = Math.max(
      existing.tvmanDamage || 0,
      typeof incoming.tvmanDamage === 'number' && isFinite(incoming.tvmanDamage) && incoming.tvmanDamage >= 0
        ? Math.min(1_000_000_000, Math.floor(incoming.tvmanDamage))
        : 0
    );
    const incomingPlaytime =
      typeof incoming.playtimeSeconds === 'number' &&
      isFinite(incoming.playtimeSeconds) &&
      incoming.playtimeSeconds >= 0
        ? Math.min(1_000_000_000, Math.floor(incoming.playtimeSeconds))
        : 0;
    const nextPlaytimeSeconds = Math.max(existing.playtimeSeconds || 0, incomingPlaytime);
    const nextJuggKilled = Boolean(existing.juggernautKilledByTvman || incoming.juggernautKilledByTvman);
    const nextTvAchievement = Boolean(
      existing.tvmanAchievementUnlocked ||
      incoming.tvmanAchievementUnlocked ||
      (nextTvmanDamage >= 6500 && nextJuggKilled)
    );
    const nextTitanDamage = Math.max(
      existing.titanDamage || 0,
      typeof incoming.titanDamage === 'number' && isFinite(incoming.titanDamage) && incoming.titanDamage >= 0
        ? Math.min(1_000_000_000, Math.floor(incoming.titanDamage))
        : 0
    );
    const nextDetainerKilledByTitan = Boolean(existing.juggernautKilledByTitan || incoming.juggernautKilledByTitan);
    const nextTitanAchievement = Boolean(
      existing.titanAchievementUnlocked ||
      incoming.titanAchievementUnlocked ||
      (nextTitanDamage >= 6500 && nextDetainerKilledByTitan)
    );
    const nextSpeakermanDamage = Math.max(
      clampServerInt(existing.speakermanDamage),
      clampServerInt(incoming.speakermanDamage)
    );
    const nextScientistKilledByTitan = Math.max(
      clampServerInt(existing.scientistKilledByTitan, 1_000_000),
      clampServerInt(incoming.scientistKilledByTitan, 1_000_000)
    );
    const nextScientistKilledByTvman = Math.max(
      clampServerInt(existing.scientistKilledByTvman, 1_000_000),
      clampServerInt(incoming.scientistKilledByTvman, 1_000_000)
    );
    const nextGman4KilledAny = Math.max(
      clampServerInt(existing.gman4KilledAny, 1_000_000),
      clampServerInt(incoming.gman4KilledAny, 1_000_000)
    );
    const nextSpeakermanAchievement = Boolean(
      existing.speakermanAchievementUnlocked ||
      incoming.speakermanAchievementUnlocked ||
      (nextScientistKilledByTitan >= 2 &&
        nextScientistKilledByTvman >= 5 &&
        nextGman4KilledAny >= 5 &&
        nextSpeakermanDamage >= 10000)
    );
    const nextScientistKilledAny = Math.max(
      clampServerInt(existing.scientistKilledAny, 1_000_000),
      clampServerInt(incoming.scientistKilledAny, 1_000_000)
    );
    const nextSkullKilledAny = Math.max(
      clampServerInt(existing.skullKilledAny, 1_000_000),
      clampServerInt(incoming.skullKilledAny, 1_000_000)
    );

    const mergedUnlocked: Record<string, boolean> = {
      videotaper: true,
      brute: true,
    };
    if (existing.unlockedChars && typeof existing.unlockedChars === 'object') {
      for (const [k, v] of Object.entries(existing.unlockedChars)) {
        if (v && UNIT_DISPLAY_NAMES[k]) mergedUnlocked[k] = true;
      }
    }
    if (incoming.unlockedChars && typeof incoming.unlockedChars === 'object') {
      for (const [k, v] of Object.entries(incoming.unlockedChars)) {
        if (v && UNIT_DISPLAY_NAMES[k]) mergedUnlocked[k] = true;
      }
    }
    if (nextPlaytimeSeconds >= 3600) {
      mergedUnlocked.clockman = true;
    }
    const nextMafiaAchievement = Boolean(
      existing.mafiaAchievementUnlocked ||
      incoming.mafiaAchievementUnlocked ||
      (mergedUnlocked.executioner && nextScientistKilledAny >= 2 && nextSkullKilledAny >= 5)
    );
    if (nextMafiaAchievement) {
      mergedUnlocked.mafia = true;
    }

    const mergedClaimedIds = sanitizeGrantIds([
      ...(Array.isArray(existing.claimedGrantIds) ? existing.claimedGrantIds : []),
      ...(Array.isArray(incoming.claimedGrantIds) ? incoming.claimedGrantIds : []),
    ]);

    const resolvedUsername =
      normUsername ||
      normalizeTgUsername(existing.username || '') ||
      findUsernameByUserId(userId);
    if (resolvedUsername && mergedClaimedIds.length > 0) {
      pruneClaimedGrants(resolvedUsername, mergedClaimedIds);
    }

    const merged = {
      ...existing,
      userId,
      ...(resolvedUsername ? { username: resolvedUsername } : {}),
      coins: nextCoins,
      unlockedChars: mergedUnlocked,
      customNickname:
        typeof incoming.customNickname === 'string' && incoming.customNickname.trim()
          ? incoming.customNickname.trim().slice(0, 20)
          : existing.customNickname,
      tvmanDamage: nextTvmanDamage,
      juggernautKilledByTvman: nextJuggKilled,
      tvmanAchievementUnlocked: nextTvAchievement,
      titanDamage: nextTitanDamage,
      juggernautKilledByTitan: nextDetainerKilledByTitan,
      titanAchievementUnlocked: nextTitanAchievement,
      speakermanDamage: nextSpeakermanDamage,
      scientistKilledByTitan: nextScientistKilledByTitan,
      scientistKilledByTvman: nextScientistKilledByTvman,
      gman4KilledAny: nextGman4KilledAny,
      speakermanAchievementUnlocked: nextSpeakermanAchievement,
      scientistKilledAny: nextScientistKilledAny,
      skullKilledAny: nextSkullKilledAny,
      mafiaAchievementUnlocked: nextMafiaAchievement,
      playtimeSeconds: nextPlaytimeSeconds,
      claimedGrantIds: mergedClaimedIds,
      updatedAt: Math.max(existingUpdatedAt, incomingUpdatedAt),
    };

    profiles[userId] = merged;
    saveProfilesData(profiles);

    const coinsData = getCoinsData();
    coinsData[userId] = merged.coins;
    saveCoinsData(coinsData);

    res.json(merged);
  });

  const isProd =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.VERCEL) ||
    __filename.endsWith('server.js');

  const aistudioAssetsDir = isProd
    ? path.join(__dirname, 'dist', 'assets', 'aistudio')
    : path.join(__dirname, 'public', 'assets', 'aistudio');

  // Serve media assets directly with caching and real 404s so missing files never return index.html
  app.use(
    '/assets/aistudio',
    express.static(aistudioAssetsDir, {
      maxAge: '1h',
      etag: true,
      index: false,
    }),
    (_req, res) => {
      res.status(404).end();
    }
  );

  if (isProd) {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/assets/')) {
        return res.status(404).json({ error: 'Not found' });
      }
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);

  // --- Real-Time PvP & Co-op Boss WebSocket Server & Room Engine ---
  interface PvpClient {
    ws: WebSocket;
    socketId: string;
    userId: string;
    name: string;
    character: string;
    roomCode?: string;
    coopRoomCode?: string;
    coopPostChoice?: 'rematch' | 'change' | null;
  }

  interface RoomData {
    code: string;
    password?: string;
    host: PvpClient;
    guest?: PvpClient;
    matchActive: boolean;
    createdAt: number;
  }

  interface CoopRoomData {
    code: string;
    password?: string;
    bossId: string;
    phase: 'lobby' | 'playing' | 'postmatch';
    matchSeq: number;
    players: PvpClient[]; // players[0] is always the host
    createdAt: number;
  }

  const COOP_MAX_PLAYERS = 5;
  const VALID_BOSS_IDS = new Set([
    'gman4',
    'scientist',
    'skull',
    'detainer',
    'astroufo',
    'astrojuggernaut',
    'watchman',
  ]);
  const sanitizeBossId = (raw: unknown) => {
    const val = String(raw || 'gman4');
    return VALID_BOSS_IDS.has(val) ? val : 'gman4';
  };

  const pvpRooms = new Map<string, RoomData>();
  const coopRooms = new Map<string, CoopRoomData>();

  function sendJson(ws: WebSocket | undefined, data: any) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(data));
      } catch (err) {
        console.warn('[WS] Send failed:', err);
      }
    }
  }

  function broadcastCoop(room: CoopRoomData, data: any, exclude?: PvpClient) {
    const serialized = JSON.stringify(data);
    for (const member of room.players) {
      if (exclude && member === exclude) continue;
      if (member.ws.readyState === WebSocket.OPEN) {
        try {
          member.ws.send(serialized);
        } catch {}
      }
    }
  }

  function serializeRoom(room: RoomData) {
    return {
      code: room.code,
      hasPassword: Boolean(room.password),
      matchActive: room.matchActive,
      host: {
        id: room.host.userId,
        name: room.host.name,
        character: room.host.character,
        isHost: true,
      },
      guest: room.guest
        ? {
            id: room.guest.userId,
            name: room.guest.name,
            character: room.guest.character,
            isHost: false,
          }
        : undefined,
    };
  }

  function serializeCoopRoom(room: CoopRoomData) {
    return {
      code: room.code,
      hasPassword: Boolean(room.password),
      bossId: room.bossId,
      phase: room.phase,
      maxPlayers: COOP_MAX_PLAYERS,
      matchSeq: room.matchSeq,
      players: room.players.map((p, idx) => ({
        id: p.socketId,
        name: p.name,
        character: p.character,
        isHost: idx === 0,
        postChoice: p.coopPostChoice ?? null,
      })),
    };
  }

  function generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  function leaveCurrentRoom(client: PvpClient) {
    if (!client.roomCode) return;
    const room = pvpRooms.get(client.roomCode);
    if (!room) {
      client.roomCode = undefined;
      return;
    }

    if (room.host === client) {
      // Host left: close room and inform guest
      if (room.guest) {
        sendJson(room.guest.ws, {
          type: 'room_closed',
          message: 'Хост покинул комнату',
        });
        room.guest.roomCode = undefined;
      }
      pvpRooms.delete(client.roomCode);
    } else if (room.guest === client) {
      // Guest left: reset guest slot and notify host
      room.guest = undefined;
      room.matchActive = false;
      if (room.host) {
        sendJson(room.host.ws, {
          type: 'opponent_left',
          message: 'Соперник покинул комнату',
          room: serializeRoom(room),
        });
      }
    }
    client.roomCode = undefined;
  }

  function leaveCurrentCoopRoom(client: PvpClient) {
    if (!client.coopRoomCode) return;
    const code = client.coopRoomCode;
    client.coopRoomCode = undefined;
    client.coopPostChoice = null;
    const room = coopRooms.get(code);
    if (!room) return;

    const idx = room.players.indexOf(client);
    if (idx === -1) return;
    const wasHost = idx === 0;
    room.players.splice(idx, 1);

    if (room.players.length === 0) {
      coopRooms.delete(code);
      return;
    }

    const serialized = serializeCoopRoom(room);
    broadcastCoop(room, {
      type: 'coop_player_left',
      playerId: client.socketId,
      playerName: client.name,
      newHostId: wasHost ? room.players[0].socketId : undefined,
      room: serialized,
    });

    // If everyone remaining already clicked "rematch" on the postmatch screen, auto-start
    if (
      room.phase === 'postmatch' &&
      room.players.length > 0 &&
      room.players.every((p) => p.coopPostChoice === 'rematch')
    ) {
      room.phase = 'playing';
      room.matchSeq += 1;
      for (const p of room.players) p.coopPostChoice = null;
      broadcastCoop(room, {
        type: 'coop_match_started',
        room: serializeCoopRoom(room),
      });
    }
  }

  const VALID_PVP_CHARS = new Set(Object.keys(UNIT_DISPLAY_NAMES));
  const sanitizePvpChar = (raw: unknown) => {
    const val = String(raw || 'videotaper');
    return VALID_PVP_CHARS.has(val) ? val : 'videotaper';
  };

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 96 * 1024 });
  const aliveSockets = new WeakMap<WebSocket, boolean>();

  const wsKeepaliveTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of pvpRooms.entries()) {
      if (now - room.createdAt > 3 * 60 * 60 * 1000 && !room.matchActive) {
        if (room.guest) {
          sendJson(room.guest.ws, { type: 'room_closed', message: 'Комната закрыта по таймауту' });
          room.guest.roomCode = undefined;
        }
        sendJson(room.host.ws, { type: 'room_closed', message: 'Комната закрыта по таймауту' });
        room.host.roomCode = undefined;
        pvpRooms.delete(code);
      }
    }
    for (const [code, room] of coopRooms.entries()) {
      if (now - room.createdAt > 3 * 60 * 60 * 1000 && room.phase !== 'playing') {
        broadcastCoop(room, { type: 'coop_room_closed', message: 'Лобби закрыто по таймауту' });
        for (const p of room.players) {
          p.coopRoomCode = undefined;
          p.coopPostChoice = null;
        }
        coopRooms.delete(code);
      }
    }
    for (const ws of wss.clients) {
      if (aliveSockets.get(ws) === false) {
        ws.terminate();
        continue;
      }
      aliveSockets.set(ws, false);
      try {
        ws.ping();
      } catch {}
    }
  }, 25_000);

  wss.on('close', () => {
    clearInterval(wsKeepaliveTimer);
  });

  wss.on('connection', (ws) => {
    aliveSockets.set(ws, true);
    ws.on('pong', () => {
      aliveSockets.set(ws, true);
    });

    const client: PvpClient = {
      ws,
      socketId: 'p_' + crypto.randomBytes(5).toString('hex'),
      userId: 'usr_' + Math.random().toString(36).substring(2, 9),
      name: 'Боец',
      character: 'videotaper',
      coopPostChoice: null,
    };

    ws.on('message', (raw) => {
      aliveSockets.set(ws, true);
      try {
        const msg = JSON.parse(raw.toString());
        switch (msg.type) {
          case 'create_room': {
            leaveCurrentRoom(client);
            leaveCurrentCoopRoom(client);
            let code = generateRoomCode();
            while (pvpRooms.has(code) || coopRooms.has(code)) {
              code = generateRoomCode();
            }
            if (msg.userId) client.userId = String(msg.userId).slice(0, 64);
            client.name = String(msg.name || 'Боец').trim().slice(0, 20) || 'Боец';
            client.character = sanitizePvpChar(msg.character);
            client.roomCode = code;

            const room: RoomData = {
              code,
              password: msg.password ? String(msg.password).trim().slice(0, 32) : undefined,
              host: client,
              matchActive: false,
              createdAt: Date.now(),
            };
            pvpRooms.set(code, room);

            sendJson(client.ws, {
              type: 'room_created',
              code,
              room: serializeRoom(room),
            });
            break;
          }

          case 'join_room': {
            leaveCurrentRoom(client);
            leaveCurrentCoopRoom(client);
            const code = String(msg.code || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            const room = pvpRooms.get(code);

            if (!room) {
              sendJson(client.ws, {
                type: 'error',
                message: 'Комната с таким кодом не найдена',
              });
              break;
            }
            if (room.guest) {
              sendJson(client.ws, {
                type: 'error',
                message: 'В комнате уже 2 игрока',
              });
              break;
            }
            if (room.matchActive) {
              sendJson(client.ws, {
                type: 'error',
                message: 'Матч в этой комнате уже начался',
              });
              break;
            }
            if (room.password && room.password !== String(msg.password || '').trim()) {
              sendJson(client.ws, {
                type: 'error',
                message: 'Неверный пароль от комнаты',
              });
              break;
            }

            if (msg.userId) client.userId = String(msg.userId).slice(0, 64);
            client.name = String(msg.name || 'Боец 2').trim().slice(0, 20) || 'Боец 2';
            client.character = sanitizePvpChar(msg.character);
            client.roomCode = code;
            room.guest = client;

            const serialized = serializeRoom(room);
            sendJson(client.ws, {
              type: 'room_joined',
              code,
              room: serialized,
            });
            sendJson(room.host.ws, {
              type: 'room_updated',
              room: serialized,
            });
            break;
          }

          case 'kick_player': {
            if (!client.roomCode) break;
            const room = pvpRooms.get(client.roomCode);
            if (!room || room.host !== client) break;
            if (room.guest) {
              const kickedGuest = room.guest;
              room.guest = undefined;
              room.matchActive = false;
              kickedGuest.roomCode = undefined;
              sendJson(kickedGuest.ws, {
                type: 'kicked',
                message: 'Хост исключил вас из комнаты',
              });
              sendJson(room.host.ws, {
                type: 'room_updated',
                room: serializeRoom(room),
              });
            }
            break;
          }

          case 'change_character': {
            if (!client.roomCode) break;
            const room = pvpRooms.get(client.roomCode);
            if (!room) break;
            client.character = sanitizePvpChar(msg.character);
            const serialized = serializeRoom(room);
            sendJson(room.host.ws, { type: 'room_updated', room: serialized });
            if (room.guest) {
              sendJson(room.guest.ws, { type: 'room_updated', room: serialized });
            }
            break;
          }

          case 'start_match': {
            if (!client.roomCode) break;
            const room = pvpRooms.get(client.roomCode);
            if (!room || room.host !== client) break;
            if (!room.guest) {
              sendJson(client.ws, {
                type: 'error',
                message: 'Для начала боя нужен 2-й игрок',
              });
              break;
            }
            room.matchActive = true;
            const matchPayload = {
              type: 'match_started',
              room: serializeRoom(room),
            };
            sendJson(room.host.ws, matchPayload);
            sendJson(room.guest.ws, matchPayload);
            break;
          }

          case 'game_sync': {
            if (!client.roomCode) break;
            const room = pvpRooms.get(client.roomCode);
            if (!room) break;
            const opponent = room.host === client ? room.guest : room.host;
            if (opponent) {
              sendJson(opponent.ws, {
                type: 'opponent_sync',
                state: msg.state,
              });
            }
            break;
          }

          case 'game_event': {
            if (!client.roomCode) break;
            const room = pvpRooms.get(client.roomCode);
            if (!room) break;
            if (msg.event?.kind === 'defeated' || msg.event?.kind === 'forfeit') {
              room.matchActive = false;
            }
            const opponent = room.host === client ? room.guest : room.host;
            if (opponent) {
              sendJson(opponent.ws, {
                type: 'opponent_event',
                event: msg.event,
              });
            }
            break;
          }

          case 'leave_room': {
            leaveCurrentRoom(client);
            break;
          }

          // --- CO-OP BOSS LOBBIES (1–5 players) ---
          case 'coop_create': {
            leaveCurrentRoom(client);
            leaveCurrentCoopRoom(client);
            let code = generateRoomCode();
            while (pvpRooms.has(code) || coopRooms.has(code)) {
              code = generateRoomCode();
            }
            if (msg.userId) client.userId = String(msg.userId).slice(0, 64);
            client.name = String(msg.name || 'Боец').trim().slice(0, 20) || 'Боец';
            client.character = sanitizePvpChar(msg.character);
            client.coopRoomCode = code;
            client.coopPostChoice = null;

            const room: CoopRoomData = {
              code,
              password: msg.password ? String(msg.password).trim().slice(0, 32) : undefined,
              bossId: sanitizeBossId(msg.bossId),
              phase: 'lobby',
              matchSeq: 0,
              players: [client],
              createdAt: Date.now(),
            };
            coopRooms.set(code, room);

            sendJson(client.ws, {
              type: 'coop_created',
              myId: client.socketId,
              room: serializeCoopRoom(room),
            });
            break;
          }

          case 'coop_join': {
            leaveCurrentRoom(client);
            leaveCurrentCoopRoom(client);
            const code = String(msg.code || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            const room = coopRooms.get(code);

            if (!room) {
              sendJson(client.ws, {
                type: 'coop_error',
                reason: 'not_found',
                message: 'Лобби с таким кодом не найдено',
              });
              break;
            }
            if (room.players.length >= COOP_MAX_PLAYERS) {
              sendJson(client.ws, {
                type: 'coop_error',
                reason: 'rejected',
                message: `В команде уже максимум (${COOP_MAX_PLAYERS}) игроков`,
              });
              break;
            }
            if (room.phase === 'playing') {
              sendJson(client.ws, {
                type: 'coop_error',
                reason: 'rejected',
                message: 'Бой в этом лобби уже идёт',
              });
              break;
            }
            if (room.password && room.password !== String(msg.password || '').trim()) {
              sendJson(client.ws, {
                type: 'coop_error',
                reason: 'rejected',
                message: 'Неверный пароль от лобби',
              });
              break;
            }

            if (msg.userId) client.userId = String(msg.userId).slice(0, 64);
            client.name = String(msg.name || `Боец ${room.players.length + 1}`).trim().slice(0, 20) || 'Боец';
            client.character = sanitizePvpChar(msg.character);
            client.coopRoomCode = code;
            client.coopPostChoice = null;
            room.players.push(client);

            const serialized = serializeCoopRoom(room);
            sendJson(client.ws, {
              type: 'coop_joined',
              myId: client.socketId,
              room: serialized,
            });
            broadcastCoop(room, { type: 'coop_room_updated', room: serialized }, client);
            break;
          }

          case 'coop_change_char': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room) break;
            client.character = sanitizePvpChar(msg.character);
            broadcastCoop(room, {
              type: 'coop_room_updated',
              room: serializeCoopRoom(room),
            });
            break;
          }

          case 'coop_change_boss': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room || room.players[0] !== client) break;
            room.bossId = sanitizeBossId(msg.bossId);
            broadcastCoop(room, {
              type: 'coop_room_updated',
              room: serializeCoopRoom(room),
            });
            break;
          }

          case 'coop_kick': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room || room.players[0] !== client) break;
            const targetId = String(msg.targetId || '');
            const idx = room.players.findIndex((p, i) => i > 0 && p.socketId === targetId);
            if (idx === -1) break;
            const kicked = room.players[idx];
            room.players.splice(idx, 1);
            kicked.coopRoomCode = undefined;
            kicked.coopPostChoice = null;
            sendJson(kicked.ws, {
              type: 'coop_kicked',
              message: 'Хост исключил вас из лобби',
            });
            broadcastCoop(room, {
              type: 'coop_room_updated',
              room: serializeCoopRoom(room),
            });
            break;
          }

          case 'coop_start': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room || room.players[0] !== client) break;
            if (room.players.length === 0) break;
            room.phase = 'playing';
            room.matchSeq += 1;
            for (const p of room.players) p.coopPostChoice = null;
            broadcastCoop(room, {
              type: 'coop_match_started',
              room: serializeCoopRoom(room),
            });
            break;
          }

          case 'coop_return_lobby': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room) break;
            if (room.players[0] === client) {
              room.phase = 'lobby';
              for (const p of room.players) p.coopPostChoice = null;
              broadcastCoop(room, {
                type: 'coop_lobby_returned',
                room: serializeCoopRoom(room),
              });
            } else {
              client.coopPostChoice = 'change';
              broadcastCoop(room, {
                type: 'coop_room_updated',
                room: serializeCoopRoom(room),
              });
            }
            break;
          }

          case 'coop_post_choice': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room || room.phase !== 'postmatch') break;
            const choice = msg.choice === 'rematch' ? 'rematch' : msg.choice === 'change' ? 'change' : null;
            client.coopPostChoice = choice;

            if (choice === 'rematch' && (room.players[0] === client || room.players.every((p) => p.coopPostChoice === 'rematch'))) {
              room.phase = 'playing';
              room.matchSeq += 1;
              for (const p of room.players) p.coopPostChoice = null;
              broadcastCoop(room, {
                type: 'coop_match_started',
                room: serializeCoopRoom(room),
              });
            } else if (choice === 'change' && room.players[0] === client) {
              room.phase = 'lobby';
              for (const p of room.players) p.coopPostChoice = null;
              broadcastCoop(room, {
                type: 'coop_lobby_returned',
                room: serializeCoopRoom(room),
              });
            } else {
              broadcastCoop(room, {
                type: 'coop_room_updated',
                room: serializeCoopRoom(room),
              });
            }
            break;
          }

          case 'coop_player_sync': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room || room.phase !== 'playing') break;
            broadcastCoop(
              room,
              {
                type: 'coop_player_sync',
                fromId: client.socketId,
                state: msg.state,
              },
              client
            );
            break;
          }

          case 'coop_boss_sync': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room || room.phase !== 'playing' || room.players[0] !== client) break;
            broadcastCoop(
              room,
              {
                type: 'coop_boss_sync',
                state: msg.state,
              },
              client
            );
            break;
          }

          case 'coop_event': {
            if (!client.coopRoomCode) break;
            const room = coopRooms.get(client.coopRoomCode);
            if (!room) break;
            const ev = msg.event;
            if (!ev || typeof ev !== 'object') break;

            if (ev.kind === 'coop_match_end' && room.players[0] === client) {
              room.phase = 'postmatch';
              for (const p of room.players) p.coopPostChoice = null;
              broadcastCoop(room, {
                type: 'coop_event',
                fromId: client.socketId,
                event: ev,
                room: serializeCoopRoom(room),
              }, client);
              sendJson(client.ws, {
                type: 'coop_room_updated',
                room: serializeCoopRoom(room),
              });
              break;
            }

            if (ev.kind === 'coop_dmg') {
              // Forward guest damage directly to current host
              const host = room.players[0];
              if (host && host !== client) {
                sendJson(host.ws, {
                  type: 'coop_event',
                  fromId: client.socketId,
                  event: ev,
                });
              }
              break;
            }

            if (ev.targetId && typeof ev.targetId === 'string') {
              const target = room.players.find((p) => p.socketId === ev.targetId);
              if (target && target !== client) {
                sendJson(target.ws, {
                  type: 'coop_event',
                  fromId: client.socketId,
                  event: ev,
                });
              }
              break;
            }

            broadcastCoop(
              room,
              {
                type: 'coop_event',
                fromId: client.socketId,
                event: ev,
              },
              client
            );
            break;
          }

          case 'coop_leave': {
            leaveCurrentCoopRoom(client);
            break;
          }
        }
      } catch (err) {
        console.warn('[WS] Message parse error:', err);
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
      leaveCurrentCoopRoom(client);
    });

    ws.on('error', () => {
      leaveCurrentRoom(client);
      leaveCurrentCoopRoom(client);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Web application running on port ${PORT}`);
    // Start Telegram polling after web server is listening
    startTelegramPolling().catch((err) => {
      console.error('[Telegram Bot] Fatal polling loop error:', err);
    });
  });
}

startServer();
