export type CharacterId = 'videotaper' | 'brute' | 'titan' | 'pcman' | 'executioner' | 'tvman' | 'speakerman' | 'injured_tvman' | 'clockman' | 'injured_titan' | 'injured_speakerman' | 'mafia';
export type EnemyId = 'gman4' | 'scientist' | 'skull' | 'detainer' | 'astroufo' | 'astrojuggernaut' | 'watchman';
export type GamePhase = 'MENU' | 'PLAYING' | 'VICTORY' | 'DEFEAT';

export interface SkillDef {
  id: string;
  slot: number;
  name: string;
  shortLabel: string;
  keyHint: string;
  icon: string;
  cooldown: number; // seconds
  color: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  maxHp: number;
  maxShield: number;
  speed: number;
  radius: number;
  accentHex: string;
  accentTailwind: string;
  cardBorderActive: string;
  buttonBg: string;
  coinPrice?: number;
  defaultUnlocked?: boolean;
  summaryLines: { icon: string; text: string }[];
  skills: SkillDef[];
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  maxHp: number;
  speed: number;
  radius: number;
  accentHex: string;
  cardBorderActive: string;
  description: string;
  coinReward: number;
}

export interface HudSnapshot {
  playerName: string;
  playerHp: number;
  playerMaxHp: number;
  playerShield: number;
  playerMaxShield: number;
  playerColor: string;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossColor: string;
  cooldowns: number[];
  maxCooldowns: number[];
  activeSkills?: SkillDef[];
  titanBattleMode?: boolean;
  execEnergyBlockActive?: boolean;
  tvmanScreenMode?: 'red' | 'orange' | 'white';
  tvmanSwordLost?: boolean;
  tvmanAbsorbActive?: boolean;
  speakermanCoreLaserActive?: boolean;
  speakermanJetpackActive?: boolean;
  injuredAbsorbActive?: boolean;
  injuredHasOrb?: boolean;
  injuredTitanDualLaserActive?: boolean;
  injuredTitanYouAreMineRemaining?: number;
  injuredSpeakermanCoreLaserActive?: boolean;
  injuredSpeakermanRushRemaining?: number;
  injuredSpeakermanSpinRemaining?: number;
  injuredSpeakermanSoundBlastRemaining?: number;
  injuredSpeakermanEyeKnifeStuck?: boolean;
  bruteAssistUsed?: boolean;
  clockmanTimeStopRemaining?: number;
  clockmanShurikenCount?: number;
  mafiaAcidSprayActive?: boolean;
  mafiaLasersActive?: boolean;
  mafiaSpinRemaining?: number;
  enemyAcidStacks?: number;
  isSandbox?: boolean;
  sandboxTimeStopped?: boolean;
  sandboxHasEnemy?: boolean;
  cutsceneActive?: boolean;
  isCoop?: boolean;
  coopAliveCount?: number;
  coopTotalCount?: number;
  coopBossMult?: number;
  coopDowned?: boolean;
  coopTeammates?: Array<{
    id: string;
    name: string;
    character: CharacterId;
    hp: number;
    maxHp: number;
    alive: boolean;
    isHost: boolean;
  }>;
  damageDealt: number;
  elapsedSeconds: number;
}

export interface CoopScoreEntry {
  id: string;
  name: string;
  character: CharacterId;
  damageDealt: number;
  alive: boolean;
  isHost: boolean;
}

export interface BattleResult {
  outcome: 'VICTORY' | 'DEFEAT';
  charId: CharacterId;
  enemyId?: EnemyId;
  pvpOpponentName?: string;
  pvpOpponentCharId?: CharacterId;
  isCoop?: boolean;
  coopPlayerCount?: number;
  coopBossMult?: number;
  coopScoreboard?: CoopScoreEntry[];
  damageDealt: number;
  elapsedSeconds: number;
  remainingHp: number;
}

export interface PvpPlayerInfo {
  id: string;
  name: string;
  character: CharacterId;
  isHost: boolean;
}

export interface PvpRoomSummary {
  code: string;
  hasPassword: boolean;
  host: PvpPlayerInfo;
  guest?: PvpPlayerInfo;
  matchActive: boolean;
}

export type CoopRoomPhase = 'lobby' | 'playing' | 'postmatch';
export type CoopPostChoice = 'rematch' | 'change' | null;

export interface CoopPlayerInfo {
  id: string;
  name: string;
  character: CharacterId;
  isHost: boolean;
  postChoice?: CoopPostChoice;
}

export interface CoopRoomSummary {
  code: string;
  hasPassword: boolean;
  bossId: EnemyId;
  phase: CoopRoomPhase;
  maxPlayers: number;
  matchSeq: number;
  players: CoopPlayerInfo[];
}

export const COOP_MAX_PLAYERS = 5;

export function getCoopBossMultiplier(playerCount: number): number {
  const clamped = Math.max(1, Math.min(COOP_MAX_PLAYERS, Math.floor(playerCount) || 1));
  return 1 + 0.5 * (clamped - 1);
}
