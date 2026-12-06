import React from 'react';
import { CHARACTERS, ENEMIES } from '../data/roster';
import { BattleResult, CharacterId, CoopRoomSummary, EnemyId, GamePhase } from '../types/game';

interface ResultModalProps {
  phase: GamePhase;
  selectedChar: CharacterId;
  selectedEnemy: EnemyId;
  lastResult: BattleResult | null;
  coins?: number;
  coopRoom?: CoopRoomSummary | null;
  coopMyId?: string;
  onCoopRematch?: () => void;
  onCoopReturnLobby?: () => void;
  onRestart: () => void;
  onGoToMenu: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  phase,
  selectedChar,
  selectedEnemy,
  lastResult,
  coins,
  coopRoom,
  coopMyId,
  onCoopRematch,
  onCoopReturnLobby,
  onRestart,
  onGoToMenu,
}) => {
  if (phase !== 'VICTORY' && phase !== 'DEFEAT') return null;

  const isVictory = phase === 'VICTORY';
  const currentHero = CHARACTERS[selectedChar];
  const isPvp = Boolean(lastResult?.pvpOpponentName);
  const isCoop = Boolean(lastResult?.isCoop);
  const hasActiveCoopRoom = Boolean(isCoop && coopRoom);
  const isCoopHost = Boolean(
    coopRoom && coopMyId && coopRoom.players.some((p) => p.id === coopMyId && p.isHost)
  );
  const myCoopChoice =
    coopRoom && coopMyId
      ? coopRoom.players.find((p) => p.id === coopMyId)?.postChoice ?? null
      : null;
  const rematchCount = coopRoom
    ? coopRoom.players.filter((p) => p.postChoice === 'rematch').length
    : 0;
  const oppCharId = lastResult?.pvpOpponentCharId || 'videotaper';
  const oppHeroName = CHARACTERS[oppCharId]?.name || 'Боец';
  const opponentLabel = isPvp
    ? `${lastResult?.pvpOpponentName} (${oppHeroName})`
    : (ENEMIES[lastResult?.enemyId ?? selectedEnemy]?.name || 'Босс');
  const bossMult = lastResult?.coopBossMult ?? 1;
  const multLabel = bossMult % 1 === 0 ? `×${bossMult}.0` : `×${bossMult.toFixed(1)}`;
  const scoreboard = lastResult?.coopScoreboard ?? [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 bg-tactical-grid backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`relative w-full bg-slate-900 border-2 clip-chamfer p-5 sm:p-6 text-center shadow-[8px_8px_0px_#020617] ${
          isCoop ? 'max-w-lg' : 'max-w-md'
        } ${isVictory ? 'border-emerald-400' : 'border-rose-500'}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-50" />

        <div className="relative z-10">
          {isCoop && (
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 mb-2 bg-cyan-950/90 border border-cyan-400/70 text-[10px] font-display font-bold text-cyan-200 uppercase tracking-wider">
              <span>🌐 КООП · {lastResult?.coopPlayerCount ?? 1} ИГР.</span>
              {bossMult > 1 && <span className="text-amber-300">БОСС {multLabel}</span>}
            </div>
          )}

          <h1
            className={`font-display text-2xl sm:text-3xl font-black uppercase tracking-wider mb-1.5 ${
              isVictory ? 'text-emerald-400' : 'text-rose-500'
            }`}
            style={{ textShadow: '3px 3px 0px #020617' }}
          >
            {isVictory ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ'}
          </h1>

          <div className="text-xs font-display text-slate-400 mb-4">
            {isCoop ? `КОМАНДА VS ${opponentLabel}` : `${currentHero.name} VS ${opponentLabel}`}
          </div>

          {isVictory && !isPvp && typeof coins === 'number' && (
            <div className="bg-amber-950/60 border-2 border-amber-400 p-2.5 mb-4 flex items-center justify-between clip-chamfer-sm shadow-[2px_2px_0px_#020617]">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl leading-none animate-bounce">🪙</span>
                <div className="text-left">
                  <div className="text-[11px] font-display font-black text-amber-300 uppercase tracking-wide">
                    НАГРАДА ЗА ПОБЕДУ
                  </div>
                  <div className="text-[10px] text-amber-200/80">Побеждён {opponentLabel}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono-num font-black text-amber-300 text-lg leading-none">
                  +{lastResult?.enemyId && ENEMIES[lastResult.enemyId] ? ENEMIES[lastResult.enemyId].coinReward : 150} 🪙
                </div>
                <div className="text-[10px] font-display text-slate-300 mt-0.5">Баланс: {coins}</div>
              </div>
            </div>
          )}

          {lastResult && (
            <div className="bg-slate-950 border-2 border-slate-800 p-3 mb-4 grid grid-cols-2 gap-3 text-center">
              <div>
                <div className="text-[10px] font-display text-slate-400">
                  {isCoop ? 'ВАШ УРОН' : 'УРОН'}
                </div>
                <div className="text-base font-mono-num font-bold text-teal-300">
                  {lastResult.damageDealt}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-display text-slate-400">ВРЕМЯ БОЯ</div>
                <div className="text-base font-mono-num font-bold text-amber-300">
                  {lastResult.elapsedSeconds.toFixed(1)}с
                </div>
              </div>
            </div>
          )}

          {isCoop && scoreboard.length > 0 && (
            <div className="bg-slate-950 border-2 border-slate-800 p-2.5 mb-4 text-left">
              <div className="flex items-center justify-between text-[10px] font-display uppercase tracking-wider text-slate-400 mb-1.5">
                <span>УРОН КОМАНДЫ</span>
                {coopRoom && rematchCount > 0 && (
                  <span className="text-emerald-300 font-bold">
                    ✓ Реванш: {rematchCount}/{coopRoom.players.length}
                  </span>
                )}
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {scoreboard.map((entry, idx) => {
                  const hero = CHARACTERS[entry.character] ?? CHARACTERS.videotaper;
                  const isMe = Boolean(coopMyId && entry.id === coopMyId);
                  const roomPlayer = coopRoom?.players.find((p) => p.id === entry.id);
                  const choice = roomPlayer?.postChoice;
                  return (
                    <div
                      key={`${entry.id}-${idx}`}
                      className={`flex items-center justify-between gap-2 px-2 py-1 border text-xs ${
                        isMe
                          ? 'bg-cyan-950/50 border-cyan-500/70'
                          : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num text-[10px] text-slate-500 w-4 shrink-0">
                          #{idx + 1}
                        </span>
                        <span className="truncate font-display font-bold text-white">
                          {entry.isHost ? '👑 ' : ''}
                          {entry.name}
                        </span>
                        <span
                          className="text-[9.5px] font-display truncate hidden sm:inline"
                          style={{ color: hero.accentHex }}
                        >
                          ({hero.name})
                        </span>
                        {!entry.alive && (
                          <span className="text-[10px]" title="Повержен">
                            💀
                          </span>
                        )}
                        {choice === 'rematch' && (
                          <span className="px-1 bg-emerald-950 border border-emerald-400/70 text-emerald-300 text-[8.5px] font-display font-bold shrink-0">
                            ✓
                          </span>
                        )}
                        {choice === 'change' && (
                          <span className="px-1 bg-cyan-950 border border-cyan-400/70 text-cyan-300 text-[8.5px] font-display font-bold shrink-0">
                            🎭
                          </span>
                        )}
                      </div>
                      <span className="font-mono-num font-bold text-teal-300 shrink-0">
                        {entry.damageDealt}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {hasActiveCoopRoom ? (
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={onCoopRematch ?? onRestart}
                  className={`arcade-btn flex-1 py-2.5 px-3 border-2 font-display text-xs tracking-wider uppercase cursor-pointer font-bold ${
                    !isCoopHost && myCoopChoice === 'rematch'
                      ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                      : 'bg-teal-400 hover:bg-teal-300 border-teal-200 text-slate-950'
                  }`}
                >
                  {isCoopHost
                    ? '▶ ЕЩЁ РАЗ'
                    : myCoopChoice === 'rematch'
                      ? '✓ ГОТОВ · ЖДЁМ ХОСТА'
                      : '▶ ЕЩЁ РАЗ'}
                </button>
                <button
                  type="button"
                  onClick={onCoopReturnLobby}
                  className="arcade-btn flex-1 py-2.5 px-3 bg-cyan-950 hover:bg-cyan-900 border-2 border-cyan-400 text-cyan-200 font-display text-xs tracking-wider uppercase cursor-pointer font-bold"
                >
                  {isCoopHost ? '🎭 В ЛОББИ' : '🎭 СМЕНИТЬ ГЕРОЯ'}
                </button>
              </div>
              <button
                type="button"
                onClick={onGoToMenu}
                className="arcade-btn w-full py-2 bg-slate-800 hover:bg-rose-950 border border-slate-600 hover:border-rose-500 text-slate-200 hover:text-rose-200 font-display text-[11px] tracking-wider uppercase cursor-pointer font-bold"
              >
                🚪 ВЫЙТИ В МЕНЮ
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="arcade-btn flex-1 py-3 bg-teal-400 hover:bg-teal-300 border-2 border-teal-200 text-slate-950 font-display text-xs tracking-wider uppercase cursor-pointer font-bold"
              >
                {isPvp ? '⚔️ В КОМНАТУ PVP' : '▶ ЕЩЁ РАЗ'}
              </button>
              <button
                type="button"
                onClick={onGoToMenu}
                className="arcade-btn flex-1 py-3 bg-slate-800 hover:bg-slate-700 border-2 border-slate-600 text-slate-200 font-display text-xs tracking-wider uppercase cursor-pointer font-bold"
              >
                МЕНЮ
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
