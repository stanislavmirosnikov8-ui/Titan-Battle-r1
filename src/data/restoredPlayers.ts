import type { CharacterId } from '../types/game';

export interface RestoredPlayerRecord {
  recordKey: string;
  targetGameId: string;
  targetUsername: string;
  grantId: string;
  mode: 'grant' | 'min_snapshot';
  coins: number;
  units: CharacterId[];
  label: string;
}

/**
 * Authoritative pre-reset player recovery records (2026-12-05).
 * Each entry has a stable `grantId` stored in `claimedGrantIds` once applied,
 * so recovery triggers automatically ONCE per player and never double-grants.
 */
export const RESTORED_PLAYER_RECORDS: RestoredPlayerRecord[] = [
  {
    recordKey: 'guest_vlpr59zipjz',
    targetGameId: 'guest_vlpr59zipjz',
    targetUsername: '',
    grantId: 'restore_20261205_guest_vlpr59zipjz',
    mode: 'min_snapshot',
    coins: 100300,
    units: [
      'videotaper',
      'brute',
      'titan',
      'injured_titan',
      'pcman',
      'executioner',
      'tvman',
      'speakerman',
      'injured_tvman',
      'clockman',
    ],
    label: 'ID guest_vlpr59zipjz (100 300 🪙 + 10 юнитов)',
  },
  {
    recordKey: 'tg_8808947279_zloi_pepsi',
    targetGameId: '8808947279',
    targetUsername: 'zloi_pepsi',
    grantId: 'restore_20261205_zloi_pepsi',
    mode: 'grant',
    coins: 2310,
    units: ['titan', 'speakerman', 'pcman', 'executioner'],
    label: '@zloi_pepsi (+2 310 🪙 + 4 юнита)',
  },
  {
    recordKey: 'tg_7866097644_titanspeakermanglather',
    targetGameId: '7866097644',
    targetUsername: 'titanspeakermanglather',
    grantId: 'restore_20261205_titanspeakermanglather',
    mode: 'grant',
    coins: 20880,
    units: ['speakerman', 'titan', 'tvman', 'executioner', 'pcman'],
    label: '@titanspeakermanglather (+20 880 🪙 + 5 юнитов)',
  },
  {
    recordKey: 'tg_7910235821_gamework4352',
    targetGameId: '7910235821',
    targetUsername: 'gamework4352',
    grantId: 'g_mxaazpdw_96e161',
    mode: 'grant',
    coins: 12880,
    units: ['speakerman', 'titan', 'tvman', 'executioner', 'pcman'],
    label: '@gamework4352 (+12 880 🪙 + 5 юнитов)',
  },
];

export function findMatchingRestoredRecords(
  userId: string,
  username?: string
): RestoredPlayerRecord[] {
  const cleanId = (userId || '').trim();
  const cleanUser = (username || '').replace(/^@+/, '').trim().toLowerCase();
  return RESTORED_PLAYER_RECORDS.filter((rec) => {
    if (cleanId && rec.targetGameId === cleanId) return true;
    if (cleanUser && rec.targetUsername && rec.targetUsername === cleanUser) return true;
    return false;
  });
}
