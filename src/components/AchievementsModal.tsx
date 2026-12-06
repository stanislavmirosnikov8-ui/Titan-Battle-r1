import React from 'react';
import {
  loadTvmanDamage,
  isJuggernautKilledByTvman,
  isTvmanAchievementUnlocked,
  loadTitanDamage,
  isDetainerKilledByTitan,
  isInjuredTitanAchievementUnlocked,
  loadSpeakermanDamage,
  loadScientistKilledByTitan,
  loadScientistKilledByTvman,
  loadGman4KilledAny,
  isInjuredSpeakermanAchievementUnlocked,
  loadScientistKilledAny,
  loadSkullKilledAny,
  isMafiaAchievementUnlocked,
  loadUnlockedChars,
} from '../utils/userProfile';

interface AchievementsModalProps {
  isOpen: boolean;
  userId: string;
  coins?: number;
  unlockedChars?: Record<string, boolean>;
  onSkipInjuredSpeakermanQuest?: () => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isOpen,
  userId,
  coins = 0,
  unlockedChars,
  onSkipInjuredSpeakermanQuest,
  onClose,
}) => {
  if (!isOpen) return null;

  const totalDamage = loadTvmanDamage(userId);
  const juggKilled = isJuggernautKilledByTvman(userId);
  const unlocked = isTvmanAchievementUnlocked(userId);
  const progress = Math.min(6500, totalDamage);
  const progressPercent = Math.min(100, (progress / 6500) * 100);

  const titanDamage = loadTitanDamage(userId);
  const detainerKilled = isDetainerKilledByTitan(userId);
  const titanUnlocked = isInjuredTitanAchievementUnlocked(userId);
  const titanProgress = Math.min(6500, titanDamage);
  const titanProgressPercent = Math.min(100, (titanProgress / 6500) * 100);

  const sciByTitan = Math.min(2, loadScientistKilledByTitan(userId));
  const sciByTvman = Math.min(5, loadScientistKilledByTvman(userId));
  const gman4Any = Math.min(5, loadGman4KilledAny(userId));
  const speakerDamage = Math.min(10000, loadSpeakermanDamage(userId));
  const speakerDmgPercent = Math.min(100, (speakerDamage / 10000) * 100);
  const speakerUnlocked = isInjuredSpeakermanAchievementUnlocked(userId);
  const canSkipSpeakerQuest = coins >= 15000;

  const hasExecutioner = Boolean((unlockedChars ?? loadUnlockedChars(userId)).executioner);
  const scientistAny = Math.min(2, loadScientistKilledAny(userId));
  const skullAny = Math.min(5, loadSkullKilledAny(userId));
  const mafiaUnlocked = isMafiaAchievementUnlocked(userId, hasExecutioner);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative max-w-md w-full max-h-[88vh] overflow-y-auto bg-slate-900 border-2 border-purple-400 clip-chamfer p-5 text-center shadow-[6px_6px_0px_#020617]">
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-50" />
        <div className="relative z-10">
          <h2 className="font-display text-lg font-black text-purple-300 uppercase mb-4">
            🏆 ДОСТИЖЕНИЯ
          </h2>

          {/* Camera Titan Achievement */}
          <div className="bg-slate-950 border-2 border-sky-700/80 p-3.5 mb-3 text-left clip-chamfer-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-sm font-bold text-sky-200">
                Мастер Камер
              </span>
              <span
                className={`text-xs font-display px-2 py-0.5 clip-chamfer-sm font-black ${
                  titanUnlocked
                    ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                    : 'bg-amber-500/20 border border-amber-400 text-amber-300'
                }`}
              >
                {titanUnlocked ? '✅ ПОЛУЧЕНО' : '🔒 НЕ ПОЛУЧЕНО'}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs text-slate-300 mb-1.5">
                  1. Нанести 6500 урона за Upgrade Titan Camera Man
                </p>
                <div className="w-full bg-slate-800 h-3 border border-slate-600 rounded-none overflow-hidden relative">
                  <div
                    className="h-full bg-sky-500 transition-all duration-300"
                    style={{ width: `${titanProgressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mt-1">
                  <span>{titanProgress} / 6500 урона</span>
                  <span>{Math.round(titanProgressPercent)}%</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  2. Убить Astro Deteiner за Upgrade Titan Camera Man
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    detainerKilled
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {detainerKilled ? '1 / 1 ✅' : '0 / 1'}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-800 text-[11px] text-sky-300 font-medium">
              Награда: открывает Injured Titan Camera Man (5500 🪙)
            </div>
          </div>

          {/* TV Man Achievement */}
          <div className="bg-slate-950 border-2 border-slate-700 p-3.5 mb-4 text-left clip-chamfer-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-sm font-bold text-white">
                ТВ Мастер
              </span>
              <span
                className={`text-xs font-display px-2 py-0.5 clip-chamfer-sm font-black ${
                  unlocked
                    ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                    : 'bg-amber-500/20 border border-amber-400 text-amber-300'
                }`}
              >
                {unlocked ? '✅ ПОЛУЧЕНО' : '🔒 НЕ ПОЛУЧЕНО'}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs text-slate-300 mb-1.5">
                  1. Нанести 6500 урона за Upgrade Titan TV Man
                </p>
                <div className="w-full bg-slate-800 h-3 border border-slate-600 rounded-none overflow-hidden relative">
                  <div
                    className="h-full bg-purple-500 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mt-1">
                  <span>{progress} / 6500 урона</span>
                  <span>{Math.round(progressPercent)}%</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  2. Убить Astro Juggernaut за Upgrade Titan TV Man
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    juggKilled
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {juggKilled ? '1 / 1 ✅' : '0 / 1'}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-800 text-[11px] text-purple-300 font-medium">
              Награда: открывает Injured Upgrade Titan TV Man (3500 🪙)
            </div>
          </div>

          {/* Injured Overloaded Speaker Man Achievement */}
          <div className="bg-slate-950 border-2 border-rose-700/80 p-3.5 mb-4 text-left clip-chamfer-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-sm font-bold text-rose-200">
                Перегруженный Спикер
              </span>
              <span
                className={`text-xs font-display px-2 py-0.5 clip-chamfer-sm font-black ${
                  speakerUnlocked
                    ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                    : 'bg-amber-500/20 border border-amber-400 text-amber-300'
                }`}
              >
                {speakerUnlocked ? '✅ ПОЛУЧЕНО' : '🔒 НЕ ПОЛУЧЕНО'}
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  1. Убить Scientist за Upgrade Titan Camera Man
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    sciByTitan >= 2
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {sciByTitan >= 2 ? '2 / 2 ✅' : `${sciByTitan} / 2`}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  2. Убить Scientist Toilet за Upgrade Titan TV Man
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    sciByTvman >= 5
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {sciByTvman >= 5 ? '5 / 5 ✅' : `${sciByTvman} / 5`}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  3. Убить G-T 4.0 на любом персонаже
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    gman4Any >= 5
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {gman4Any >= 5 ? '5 / 5 ✅' : `${gman4Any} / 5`}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <p className="text-xs text-slate-300 mb-1.5">
                  4. Нанести 10000 урона за Upgrade Titan Speaker Man
                </p>
                <div className="w-full bg-slate-800 h-3 border border-slate-600 rounded-none overflow-hidden relative">
                  <div
                    className="h-full bg-rose-500 transition-all duration-300"
                    style={{ width: `${speakerDmgPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mt-1">
                  <span>{speakerDamage} / 10000 урона</span>
                  <span>{Math.round(speakerDmgPercent)}%</span>
                </div>
              </div>
            </div>

            {!speakerUnlocked && onSkipInjuredSpeakermanQuest && (
              <div className="mt-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={onSkipInjuredSpeakermanQuest}
                  disabled={!canSkipSpeakerQuest}
                  className={`arcade-btn w-full py-1.5 font-display text-xs font-black uppercase clip-chamfer-sm flex items-center justify-center gap-1.5 ${
                    canSkipSpeakerQuest
                      ? 'bg-amber-400 hover:bg-amber-300 border border-amber-200 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 border border-slate-600 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>⏩ СКИПНУТЬ КВЕСТ</span>
                  <span className="font-mono-num">(15000 🪙)</span>
                </button>
              </div>
            )}

            <div className="mt-3 pt-2 border-t border-slate-800 text-[11px] text-rose-300 font-medium">
              Награда: открывает Injured Overloaded Upgrade Titan Speaker Man (17500 🪙)
            </div>
          </div>

          {/* The Mafia Achievement */}
          <div className="bg-slate-950 border-2 border-lime-600/80 p-3.5 mb-4 text-left clip-chamfer-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-sm font-bold text-lime-300">
                The Mafia
              </span>
              <span
                className={`text-xs font-display px-2 py-0.5 clip-chamfer-sm font-black ${
                  mafiaUnlocked
                    ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                    : 'bg-amber-500/20 border border-amber-400 text-amber-300'
                }`}
              >
                {mafiaUnlocked ? '✅ ПОЛУЧЕНО' : '🔒 НЕ ПОЛУЧЕНО'}
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  1. Иметь Semi-Titan Executioner
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    hasExecutioner
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {hasExecutioner ? '1 / 1 ✅' : '0 / 1'}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  2. Убить Scientist Toilet на любом персонаже
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    scientistAny >= 2
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {scientistAny >= 2 ? '2 / 2 ✅' : `${scientistAny} / 2`}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  3. Убить Skull Toilet на любом персонаже
                </span>
                <span
                  className={`shrink-0 text-[11px] font-mono-num font-bold px-2 py-0.5 border ${
                    skullAny >= 5
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}
                >
                  {skullAny >= 5 ? '5 / 5 ✅' : `${skullAny} / 5`}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-slate-800 text-[11px] text-lime-300 font-medium">
              Награда: открывает Semi-Titan Mafia (бесплатно!)
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="arcade-btn w-full py-2 bg-purple-600 hover:bg-purple-500 border-2 border-purple-300 text-white font-display text-xs font-black uppercase cursor-pointer clip-chamfer-sm"
          >
            ЗАКРЫТЬ
          </button>
        </div>
      </div>
    </div>
  );
};
