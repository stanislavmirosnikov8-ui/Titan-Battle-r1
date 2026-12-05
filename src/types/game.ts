export type CharacterId = 'videotaper' | 'brute' | 'titan' | 'pcman' | 'executioner' | 'tvman' | 'speakerman' | 'injured_tvman' | 'clockman' | 'injured_titan' | 'injured_speakerman';
export type EnemyId = 'gman4' | 'scientist' | 'skull' | 'detainer' | 'astroufo' | 'astrojuggernaut';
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
  isSandbox?: boolean;
  sandboxTimeStopped?: boolean;
  sandboxHasEnemy?: boolean;
  cutsceneActive?: boolean;
  damageDealt: number;
  elapsedSeconds: number;
}

export interface BattleResult {
  outcome: 'VICTORY' | 'DEFEAT';
  charId: CharacterId;
  enemyId?: EnemyId;
  pvpOpponentName?: string;
  pvpOpponentCharId?: CharacterId;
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
