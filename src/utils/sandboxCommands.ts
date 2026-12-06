import { CHARACTERS, ENEMIES } from '../data/roster';
import { CharacterId, EnemyId } from '../types/game';

export type ParsedSandboxCommand =
  | { kind: 'game'; charId: CharacterId }
  | { kind: 'spawn_enemy'; enemyId: EnemyId }
  | { kind: 'spawn_dummy' }
  | { kind: 'spawn_hero_dummy'; charId: CharacterId }
  | { kind: 'time'; stopped: boolean }
  | { kind: 'clear' }
  | { kind: 'heal' }
  | { kind: 'help' }
  | { kind: 'error'; message: string };

const CHARACTER_ALIASES: Record<string, CharacterId> = {
  videotaper: 'videotaper',
  'prototype videotaper': 'videotaper',
  taper: 'videotaper',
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
  'camera man': 'titan',
  utc: 'titan',
  utcm: 'titan',
  'титан камерамен': 'titan',
  'титан камера мен': 'titan',
  'апгрейд титан камерамен': 'titan',
  'апгрейд титан камера мен': 'titan',
  'камерамен': 'titan',

  injured_titan: 'injured_titan',
  'injured titan': 'injured_titan',
  'injured titan camera man': 'injured_titan',
  'injured titan cameraman': 'injured_titan',
  'injured cameraman': 'injured_titan',
  'injured camera man': 'injured_titan',
  'injured utcm': 'injured_titan',
  'injured utc': 'injured_titan',
  itcm: 'injured_titan',
  'раненый титан камерамен': 'injured_titan',
  'раненый титан камера мен': 'injured_titan',
  'раненый камерамен': 'injured_titan',
  'раненый камера мен': 'injured_titan',
  'раненый титан': 'injured_titan',
  'поврежденный титан камерамен': 'injured_titan',
  'поврежденный камерамен': 'injured_titan',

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

  injured_speakerman: 'injured_speakerman',
  'injured speakerman': 'injured_speakerman',
  'injured speaker man': 'injured_speakerman',
  'injured overloaded': 'injured_speakerman',
  'injured overloaded speakerman': 'injured_speakerman',
  'injured overloaded speaker man': 'injured_speakerman',
  'injured overloaded upgrade titan speaker man': 'injured_speakerman',
  'injured overloaded upgrade titan speakerman': 'injured_speakerman',
  'overloaded speakerman': 'injured_speakerman',
  'overloaded speaker man': 'injured_speakerman',
  'overloaded titan speaker man': 'injured_speakerman',
  'overloaded utsm': 'injured_speakerman',
  'injured utsm': 'injured_speakerman',
  ioutsm: 'injured_speakerman',
  'раненый спикермен': 'injured_speakerman',
  'раненый спикер мен': 'injured_speakerman',
  'перегруженный спикермен': 'injured_speakerman',
  'перегруженный спикер мен': 'injured_speakerman',
  'раненый перегруженный спикермен': 'injured_speakerman',
  'раненый титан спикермен': 'injured_speakerman',
  'перегруженный титан спикермен': 'injured_speakerman',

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
  'мафия': 'mafia',
  'полутитан мафия': 'mafia',
  'семи титан мафия': 'mafia',
};

const ENEMY_ALIASES: Record<string, EnemyId> = {
  gman4: 'gman4',
  gman: 'gman4',
  'g man': 'gman4',
  'g man 4': 'gman4',
  'g man 4 0': 'gman4',
  'g toilet': 'gman4',
  'g toilet 4': 'gman4',
  'g toilet 4 0': 'gman4',
  gt4: 'gman4',
  'джимен': 'gman4',
  'джи мен': 'gman4',
  'гмен': 'gman4',

  scientist: 'scientist',
  'scientist toilet': 'scientist',
  'chief scientist': 'scientist',
  'ученый': 'scientist',
  'учёный': 'scientist',
  'саентист': 'scientist',

  skull: 'skull',
  'skull toilet': 'skull',
  'череп': 'skull',
  'скулл': 'skull',

  detainer: 'detainer',
  deteiner: 'detainer',
  'astro detainer': 'detainer',
  'astro deteiner': 'detainer',
  'детейнер': 'detainer',
  'астро детейнер': 'detainer',

  astroufo: 'astroufo',
  'astro ufo': 'astroufo',
  ufo: 'astroufo',
  overseer: 'astroufo',
  assailant: 'astroufo',
  'уфо': 'astroufo',
  'астро уфо': 'astroufo',
  'нло': 'astroufo',

  astrojuggernaut: 'astrojuggernaut',
  'astro juggernaut': 'astrojuggernaut',
  juggernaut: 'astrojuggernaut',
  jugg: 'astrojuggernaut',
  'джаггернаут': 'astrojuggernaut',
  'астро джаггернаут': 'astrojuggernaut',
  'джага': 'astrojuggernaut',

  watchman: 'watchman',
  'watch man': 'watchman',
  'watch man of doom': 'watchman',
  'watchman of doom': 'watchman',
  doom: 'watchman',
  wod: 'watchman',
  'дум': 'watchman',
  'вотчмен': 'watchman',
  'вотчмен оф дум': 'watchman',
  'страж рока': 'watchman',
};

const DUMMY_ALIASES = new Set([
  'dummy',
  'думи',
  'дамми',
  'думми',
  'манекен',
  'болванка',
  'кукла',
]);

function normalizeArg(raw: string): string {
  return raw
    .trim()
    .replace(/^['"«»„“”`()]+|['"«»„“”`()]+$/g, '')
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveCharacterArg(raw: string): CharacterId | null {
  const clean = normalizeArg(raw);
  if (!clean) return null;
  if (CHARACTER_ALIASES[clean]) return CHARACTER_ALIASES[clean];
  const under = clean.replace(/\s+/g, '_');
  if (under in CHARACTERS) return under as CharacterId;

  // Partial name match across roster (prefer more specific names like injured_tvman first)
  const ids = Object.keys(CHARACTERS) as CharacterId[];
  const ordered = [...ids].sort((a, b) => CHARACTERS[b].name.length - CHARACTERS[a].name.length);
  for (const id of ordered) {
    const full = normalizeArg(CHARACTERS[id].name);
    if (full === clean) return id;
  }
  if (clean.length >= 3) {
    const matches = ordered.filter(
      (id) => id.includes(under) || normalizeArg(CHARACTERS[id].name).includes(clean)
    );
    if (matches.length === 1) return matches[0];
  }
  return null;
}

export function resolveEnemyArg(raw: string): EnemyId | 'dummy' | null {
  const clean = normalizeArg(raw);
  if (!clean) return null;
  if (DUMMY_ALIASES.has(clean)) return 'dummy';
  if (ENEMY_ALIASES[clean]) return ENEMY_ALIASES[clean];
  const compact = clean.replace(/\s+/g, '');
  if (compact in ENEMIES) return compact as EnemyId;

  const ids = Object.keys(ENEMIES) as EnemyId[];
  for (const id of ids) {
    if (normalizeArg(ENEMIES[id].name) === clean) return id;
  }
  if (clean.length >= 3) {
    const matches = ids.filter(
      (id) => id.includes(compact) || normalizeArg(ENEMIES[id].name).includes(clean)
    );
    if (matches.length === 1) return matches[0];
  }
  return null;
}

export function parseSandboxCommand(input: string): ParsedSandboxCommand {
  const trimmed = String(input || '').trim();
  if (!trimmed) {
    return { kind: 'error', message: 'Введите команду (например: /spawn dummy)' };
  }

  const normalizedStart = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const match = normalizedStart.match(/^\/([a-zA-Zа-яА-ЯёЁ]+)(?:\s+([\s\S]*))?$/);
  if (!match) {
    return { kind: 'error', message: 'Неизвестный формат. Нажмите «?» чтобы увидеть все команды.' };
  }

  const cmd = match[1].toLowerCase();
  const arg = (match[2] || '').trim();

  if (cmd === 'game' || cmd === 'char' || cmd === 'hero') {
    if (!arg) {
      return { kind: 'error', message: 'Укажите персонажа: /game "Titan Clock Man" (или /game clockman)' };
    }
    const charId = resolveCharacterArg(arg);
    if (!charId) {
      return { kind: 'error', message: `Персонаж «${arg}» не найден. Нажмите «?» для списка.` };
    }
    return { kind: 'game', charId };
  }

  if (cmd === 'spawn') {
    if (!arg) {
      return { kind: 'error', message: 'Укажите врага: /spawn dummy или /spawn "G-Toilet 4.0"' };
    }
    const target = resolveEnemyArg(arg);
    if (!target) {
      return { kind: 'error', message: `Враг «${arg}» не найден. Доступны боссы и dummy.` };
    }
    if (target === 'dummy') {
      return { kind: 'spawn_dummy' };
    }
    return { kind: 'spawn_enemy', enemyId: target };
  }

  if (cmd === 'dummy') {
    if (!arg) {
      return { kind: 'spawn_dummy' };
    }
    const clean = normalizeArg(arg);
    if (DUMMY_ALIASES.has(clean)) {
      return { kind: 'spawn_dummy' };
    }
    const charId = resolveCharacterArg(arg);
    if (!charId) {
      return { kind: 'error', message: `Персонаж «${arg}» не найден. Пример: /dummy titan` };
    }
    return { kind: 'spawn_hero_dummy', charId };
  }

  if (cmd === 'time') {
    const mode = normalizeArg(arg);
    if (mode === 'stop' || mode === 'freeze' || mode === 'off' || mode === 'стоп') {
      return { kind: 'time', stopped: true };
    }
    if (
      mode === 'restore' ||
      mode === 'resume' ||
      mode === 'start' ||
      mode === 'on' ||
      mode === 'unstop' ||
      mode === 'вернуть' ||
      mode === 'возобновить'
    ) {
      return { kind: 'time', stopped: false };
    }
    return { kind: 'error', message: 'Используйте: /time stop или /time restore' };
  }

  if (cmd === 'clear' || cmd === 'kill' || cmd === 'clean') {
    return { kind: 'clear' };
  }

  if (cmd === 'heal' || cmd === 'hp' || cmd === 'cd') {
    return { kind: 'heal' };
  }

  if (cmd === 'help' || cmd === 'commands' || cmd === 'cmd') {
    return { kind: 'help' };
  }

  return { kind: 'error', message: `Неизвестная команда /${cmd}. Нажмите «?» для списка.` };
}

export interface SandboxCommandDoc {
  syntax: string;
  description: string;
  example: string;
  colorClass: string;
}

export const SANDBOX_COMMAND_DOCS: SandboxCommandDoc[] = [
  {
    syntax: '/game "название персонажа"',
    description: 'Превратиться в любого персонажа (можно без кавычек и даже закрытых героев).',
    example: '/game "Titan Clock Man"',
    colorClass: 'text-amber-300 border-amber-500/40',
  },
  {
    syntax: '/spawn "название врага"',
    description: 'Заспавнить любого босса или манекен dummy (1000 HP, не двигается и не атакует).',
    example: '/spawn dummy',
    colorClass: 'text-rose-300 border-rose-500/40',
  },
  {
    syntax: '/time stop  |  /time restore',
    description: 'Остановить или вернуть время для врагов (как Тайм стоп у Titan Clock Man).',
    example: '/time stop',
    colorClass: 'text-slate-200 border-slate-400/50',
  },
  {
    syntax: '/dummy "название персонажа"',
    description: 'Заспавнить манекен со скином и HP выбранного персонажа (не атакует и не двигается).',
    example: '/dummy tvman',
    colorClass: 'text-teal-300 border-teal-500/40',
  },
  {
    syntax: '/clear  |  /heal',
    description: 'Убрать врага с арены (/clear) или восстановить себе HP, щит и КД (/heal).',
    example: '/clear',
    colorClass: 'text-emerald-300 border-emerald-500/40',
  },
];
