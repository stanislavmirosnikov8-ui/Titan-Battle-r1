import React, { useRef, useState } from 'react';
import { CHARACTERS } from '../data/roster';
import { CharacterId, HudSnapshot } from '../types/game';
import { SkillIcon } from './SkillIcon';

interface BottomHudProps {
  charId: CharacterId;
  hud: HudSnapshot;
  forceLandscape: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onTriggerSkill: (slot: number) => void;
}

export const BottomHud: React.FC<BottomHudProps> = ({
  charId,
  hud,
  forceLandscape,
  onJoystickMove,
  onTriggerSkill,
}) => {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  if (hud.cutsceneActive || hud.coopDowned) return null;

  const hero = CHARACTERS[charId];
  const skills = hud.activeSkills ?? hero.skills;
  const isEightSkills = skills.length >= 8;
  const isSevenSkills = skills.length >= 7;
  const isSixSkills = skills.length >= 6;
  const isBattleMode = Boolean(hud.titanBattleMode);
  const tvmanMode = charId === 'tvman' ? hud.tvmanScreenMode ?? 'red' : null;
  const tvmanModeMeta =
    tvmanMode === 'red'
      ? { label: '🟥 Экран: Красный', cls: 'bg-red-500/20 border-red-400/70 text-red-200' }
      : tvmanMode === 'orange'
        ? { label: '🟧 Экран: Оранжевый', cls: 'bg-orange-500/20 border-orange-400/70 text-orange-200' }
        : tvmanMode === 'white'
          ? { label: '⬜ Экран: Белый', cls: 'bg-slate-200/20 border-slate-300/70 text-slate-100' }
          : null;

  const updateJoystick = (clientX: number, clientY: number) => {
    const zone = zoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;

    if (forceLandscape) {
      const rotX = dy;
      const rotY = -dx;
      dx = rotX;
      dy = rotY;
    }

    const maxR = Math.max(18, rect.width * 0.36);
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnobOffset({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetJoystick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const iconSizeClass = isEightSkills
    ? 'w-4 h-4 sm:w-5 sm:h-5'
    : isSevenSkills
      ? 'w-4 h-4 sm:w-5 sm:h-5'
      : isSixSkills
        ? 'w-5 h-5 sm:w-6 sm:h-6'
        : 'w-6 h-6 sm:w-7 sm:h-7';

  return (
    <div className="bottom-hud-root pointer-events-none fixed bottom-0 left-0 right-0 z-10 p-1.5 sm:p-2.5 flex justify-between items-end">
      {/* Compact Touch Joystick */}
      <div className="pointer-events-auto flex flex-col items-start">
        <div
          ref={zoneRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetJoystick();
          }}
          onPointerCancel={resetJoystick}
          style={{ touchAction: 'none' }}
          className="relative w-[74px] h-[74px] sm:w-[84px] sm:h-[84px] bg-slate-950/75 border-2 border-slate-500/80 clip-chamfer-sm flex items-center justify-center opacity-85 hover:opacity-100"
        >
          <div
            className="w-7 h-7 sm:w-8 sm:h-8 bg-teal-400 border-2 border-white shadow-[0_0_8px_rgba(30,242,200,0.65)] pointer-events-none"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Sharp Chamfered Ability Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-1 max-w-[78%]">
        {isBattleMode && (
          <div className="px-2 py-0.5 bg-amber-500/20 border border-amber-400/70 text-[10px] font-display font-bold text-amber-300 tracking-wide uppercase">
            🔨 Боевой режим (-35% урона)
          </div>
        )}
        {charId === 'executioner' && hud.execEnergyBlockActive && (
          <div className="px-2 py-0.5 bg-red-500/25 border border-red-400/85 text-[10px] font-display font-bold text-red-100 tracking-wide uppercase">
            🛡️ Энерго-блок: -50% скор., отражение орбов, хил от лазеров (C/6 выкл)
          </div>
        )}
        {tvmanModeMeta && (
          <div className="flex flex-wrap justify-end gap-1">
            {hud.tvmanAbsorbActive && (
              <div className="px-2 py-0.5 bg-emerald-500/25 border border-emerald-400/80 text-[10px] font-display font-bold text-emerald-200 tracking-wide uppercase">
                🛡️ Поглощение активно
              </div>
            )}
            {hud.tvmanSwordLost && (
              <div className="px-2 py-0.5 bg-purple-950/80 border border-purple-400/70 text-[10px] font-display font-bold text-purple-200 tracking-wide uppercase">
                ✊ Без меча
              </div>
            )}
            <div className={`px-2 py-0.5 border text-[10px] font-display font-bold tracking-wide uppercase ${tvmanModeMeta.cls}`}>
              {tvmanModeMeta.label}
            </div>
          </div>
        )}
        {charId === 'speakerman' && (hud.speakermanCoreLaserActive || hud.speakermanJetpackActive) && (
          <div className="flex flex-wrap justify-end gap-1">
            {hud.speakermanCoreLaserActive && (
              <div className="px-2 py-0.5 bg-red-500/25 border border-red-400/80 text-[10px] font-display font-bold text-red-200 tracking-wide uppercase">
                🔴 Ядро активно (нажмите для выкл)
              </div>
            )}
            {hud.speakermanJetpackActive && (
              <div className="px-2 py-0.5 bg-orange-500/20 border border-orange-400/75 text-[10px] font-display font-bold text-orange-200 tracking-wide uppercase">
                🚀 Джетпак: только Бластеры и Ядро
              </div>
            )}
          </div>
        )}
        {charId === 'injured_speakerman' &&
          (hud.injuredSpeakermanCoreLaserActive ||
            (hud.injuredSpeakermanSoundBlastRemaining ?? 0) > 0 ||
            (hud.injuredSpeakermanSpinRemaining ?? 0) > 0 ||
            (hud.injuredSpeakermanRushRemaining ?? 0) > 0 ||
            hud.injuredSpeakermanEyeKnifeStuck) && (
            <div className="flex flex-wrap justify-end gap-1">
              {hud.injuredSpeakermanCoreLaserActive && (
                <div className="px-2 py-0.5 bg-red-500/25 border border-red-400/85 text-[10px] font-display font-bold text-red-100 tracking-wide uppercase">
                  🔴 Лазер ядра (-40% скор., E/3 выкл)
                </div>
              )}
              {(hud.injuredSpeakermanSoundBlastRemaining ?? 0) > 0 && (
                <div className="px-2 py-0.5 bg-rose-600/30 border border-rose-400/85 text-[10px] font-display font-bold text-rose-100 tracking-wide uppercase">
                  🔊 Звуковой взрыв: {(hud.injuredSpeakermanSoundBlastRemaining ?? 0).toFixed(1)}с
                </div>
              )}
              {(hud.injuredSpeakermanSpinRemaining ?? 0) > 0 && (
                <div className="px-2 py-0.5 bg-red-700/35 border border-red-300/90 text-[10px] font-display font-bold text-red-100 tracking-wide uppercase">
                  🌀 Спин 360°: {(hud.injuredSpeakermanSpinRemaining ?? 0).toFixed(1)}с
                </div>
              )}
              {(hud.injuredSpeakermanRushRemaining ?? 0) > 0 && (
                <div className="px-2 py-0.5 bg-orange-500/25 border border-orange-400/85 text-[10px] font-display font-bold text-orange-100 tracking-wide uppercase">
                  🚀 Раш: {(hud.injuredSpeakermanRushRemaining ?? 0).toFixed(1)}с (без наводки)
                </div>
              )}
              {hud.injuredSpeakermanEyeKnifeStuck && (
                <div className="px-2 py-0.5 bg-rose-950/90 border border-rose-500/80 text-[10px] font-display font-bold text-rose-200 tracking-wide uppercase">
                  🔪 Нож в глазу: 16/с · 25% промах
                </div>
              )}
            </div>
          )}
        {charId === 'injured_tvman' && (hud.injuredAbsorbActive || hud.injuredHasOrb) && (
          <div className="flex flex-wrap justify-end gap-1">
            {hud.injuredHasOrb ? (
              <div className="px-2 py-0.5 bg-fuchsia-500/25 border border-fuchsia-400/80 text-[10px] font-display font-bold text-fuchsia-200 tracking-wide uppercase">
                🟣 Орб в клешне (нажмите E/3 чтобы бросить)
              </div>
            ) : (
              <div className="px-2 py-0.5 bg-purple-500/25 border border-purple-400/80 text-[10px] font-display font-bold text-purple-200 tracking-wide uppercase">
                🌀 Поглощение активно (нажмите для выкл)
              </div>
            )}
          </div>
        )}
        {charId === 'injured_titan' &&
          (hud.injuredTitanDualLaserActive ||
            hud.injuredAbsorbActive ||
            hud.injuredHasOrb ||
            (hud.injuredTitanYouAreMineRemaining ?? 0) > 0) && (
            <div className="flex flex-wrap justify-end gap-1">
              {(hud.injuredTitanYouAreMineRemaining ?? 0) > 0 && (
                <div className="px-2 py-0.5 bg-red-600/30 border border-red-400/85 text-[10px] font-display font-bold text-red-100 tracking-wide uppercase">
                  YOU&apos;RE MINE: {(hud.injuredTitanYouAreMineRemaining ?? 0).toFixed(1)}с
                </div>
              )}
              {hud.injuredTitanDualLaserActive && (
                <div className="px-2 py-0.5 bg-sky-500/25 border border-sky-400/80 text-[10px] font-display font-bold text-sky-200 tracking-wide uppercase">
                  ⚡ Лазеры активны (нажмите ПКМ/Q для выкл)
                </div>
              )}
              {hud.injuredHasOrb ? (
                <div className="px-2 py-0.5 bg-cyan-500/25 border border-cyan-300/85 text-[10px] font-display font-bold text-cyan-100 tracking-wide uppercase">
                  💠 Орб в клешне (нажмите F/5 чтобы бросить)
                </div>
              ) : hud.injuredAbsorbActive ? (
                <div className="px-2 py-0.5 bg-cyan-500/20 border border-cyan-400/80 text-[10px] font-display font-bold text-cyan-200 tracking-wide uppercase">
                  🌀 Поглощение активно (нажмите для выкл)
                </div>
              ) : null}
            </div>
          )}
        {charId === 'clockman' && ((hud.clockmanTimeStopRemaining ?? 0) > 0 || (hud.clockmanShurikenCount ?? 0) > 0) && (
          <div className="flex flex-wrap justify-end gap-1">
            {(hud.clockmanTimeStopRemaining ?? 0) > 0 && (
              <div className="px-2 py-0.5 bg-slate-800/90 border border-slate-300/80 text-[10px] font-display font-bold text-slate-100 tracking-wide uppercase">
                ⏳ Тайм стоп: {(hud.clockmanTimeStopRemaining ?? 0).toFixed(1)}с (-50% урон)
              </div>
            )}
            {(hud.clockmanShurikenCount ?? 0) > 0 && (
              <div className="px-2 py-0.5 bg-amber-500/20 border border-amber-400/80 text-[10px] font-display font-bold text-amber-200 tracking-wide uppercase">
                ✴️ Сюрикены: {hud.clockmanShurikenCount}/6
              </div>
            )}
          </div>
        )}
        {charId === 'mafia' &&
          (hud.mafiaAcidSprayActive ||
            hud.mafiaLasersActive ||
            (hud.mafiaSpinRemaining ?? 0) > 0 ||
            (hud.enemyAcidStacks ?? 0) > 0) && (
            <div className="flex flex-wrap justify-end gap-1">
              {hud.mafiaAcidSprayActive && (
                <div className="px-2 py-0.5 bg-lime-500/25 border border-lime-400/85 text-[10px] font-display font-bold text-lime-200 tracking-wide uppercase">
                  ☣️ Спрей ВКЛ (70/с)
                </div>
              )}
              {hud.mafiaLasersActive && (
                <div className="px-2 py-0.5 bg-yellow-500/25 border border-yellow-400/85 text-[10px] font-display font-bold text-yellow-200 tracking-wide uppercase">
                  ⚡ Лазеры ВКЛ (7/0.1с)
                </div>
              )}
              {(hud.mafiaSpinRemaining ?? 0) > 0 && (
                <div className="px-2 py-0.5 bg-lime-600/30 border border-lime-300/90 text-[10px] font-display font-bold text-lime-100 tracking-wide uppercase">
                  🌀 Спин: {(hud.mafiaSpinRemaining ?? 0).toFixed(1)}с
                </div>
              )}
              {(hud.enemyAcidStacks ?? 0) > 0 && (
                <div className="px-2 py-0.5 bg-emerald-950/90 border border-lime-400/80 text-[10px] font-mono-num font-bold text-lime-300 tracking-wide uppercase">
                  🧪 Кислота ×{hud.enemyAcidStacks} (-{hud.enemyAcidStacks}/с)
                </div>
              )}
            </div>
          )}
        <div className="flex flex-wrap justify-end gap-1 sm:gap-1.5">
          {skills.map((skill, idx) => {
            const cd = hud.cooldowns[idx] ?? 0;
            const maxCd = hud.maxCooldowns[idx] || 1;
            const isInfinite = !Number.isFinite(cd);
            const isSpeakerCoreToggleOn = charId === 'speakerman' && idx === 2 && Boolean(hud.speakermanCoreLaserActive);
            const isInjuredSpeakerCoreToggleOn =
              charId === 'injured_speakerman' && idx === 2 && Boolean(hud.injuredSpeakermanCoreLaserActive);
            const isInjuredSpeakerSoundActive =
              charId === 'injured_speakerman' && idx === 3 && (hud.injuredSpeakermanSoundBlastRemaining ?? 0) > 0;
            const isInjuredSpeakerSpinActive =
              charId === 'injured_speakerman' && idx === 5 && (hud.injuredSpeakermanSpinRemaining ?? 0) > 0;
            const isInjuredSpeakerRushActive =
              charId === 'injured_speakerman' && idx === 6 && (hud.injuredSpeakermanRushRemaining ?? 0) > 0;
            const isInjuredSpeakerChannelActive =
              isInjuredSpeakerSoundActive || isInjuredSpeakerSpinActive || isInjuredSpeakerRushActive;
            const isInjuredTitanLaserToggleOn =
              charId === 'injured_titan' && idx === 1 && Boolean(hud.injuredTitanDualLaserActive);
            const isInjuredAbsorbToggleOn =
              ((charId === 'injured_tvman' && idx === 2) || (charId === 'injured_titan' && idx === 4)) &&
              Boolean(hud.injuredAbsorbActive);
            const isInjuredHasOrb =
              ((charId === 'injured_tvman' && idx === 2) || (charId === 'injured_titan' && idx === 4)) &&
              Boolean(hud.injuredHasOrb);
            const isYouAreMineActive =
              charId === 'injured_titan' && idx === 2 && (hud.injuredTitanYouAreMineRemaining ?? 0) > 0;
            const isTvmanAbsorbActive = charId === 'tvman' && idx === 7 && Boolean(hud.tvmanAbsorbActive);
            const isBruteAssistUsed = charId === 'brute' && idx === 4 && Boolean(hud.bruteAssistUsed);
            const isClockTimeStopActive = charId === 'clockman' && idx === 1 && (hud.clockmanTimeStopRemaining ?? 0) > 0;
            const isExecEnergyBlockToggleOn =
              charId === 'executioner' && idx === 5 && Boolean(hud.execEnergyBlockActive);
            const isMafiaSprayToggleOn =
              charId === 'mafia' && idx === 1 && Boolean(hud.mafiaAcidSprayActive);
            const isMafiaLasersToggleOn =
              charId === 'mafia' && idx === 4 && Boolean(hud.mafiaLasersActive);
            const isMafiaSpinActive =
              charId === 'mafia' && idx === 5 && (hud.mafiaSpinRemaining ?? 0) > 0;
            const isToggleActive =
              isSpeakerCoreToggleOn ||
              isInjuredSpeakerCoreToggleOn ||
              isInjuredTitanLaserToggleOn ||
              isInjuredAbsorbToggleOn ||
              isExecEnergyBlockToggleOn ||
              isMafiaSprayToggleOn ||
              isMafiaLasersToggleOn;
            const isJetpackRestricted =
              (charId === 'speakerman' && Boolean(hud.speakermanJetpackActive) && idx !== 2 && idx !== 4) ||
              (charId === 'executioner' && Boolean(hud.execEnergyBlockActive) && idx !== 5) ||
              (charId === 'injured_titan' && (hud.injuredTitanYouAreMineRemaining ?? 0) > 0) ||
              (charId === 'injured_speakerman' &&
                ((hud.injuredSpeakermanSoundBlastRemaining ?? 0) > 0 ||
                  (hud.injuredSpeakermanSpinRemaining ?? 0) > 0) &&
                !isInjuredSpeakerCoreToggleOn);
            const onCooldown = isBruteAssistUsed || isInfinite || (cd > 0.05 && !isToggleActive);
            const isDisabled = onCooldown || isJetpackRestricted;
            const pct = isBruteAssistUsed || isInfinite
              ? 100
              : onCooldown
                ? Math.min(100, (cd / (Number.isFinite(maxCd) ? maxCd : 1)) * 100)
                : 0;

            const accentColor = skill.color || '#38bdf8';

            return (
              <button
                key={skill.id}
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTriggerSkill(skill.slot);
                }}
                disabled={isDisabled}
                title={`${skill.name} (${skill.keyHint})`}
                style={{
                  background: isDisabled
                    ? 'rgba(2, 6, 23, 0.94)'
                    : `radial-gradient(circle at 50% 30%, ${accentColor}28 0%, rgba(2, 6, 23, 0.96) 80%)`,
                  borderColor:
                    isSpeakerCoreToggleOn ||
                    isInjuredSpeakerCoreToggleOn ||
                    isInjuredSpeakerChannelActive ||
                    isYouAreMineActive ||
                    isExecEnergyBlockToggleOn
                      ? '#f87171'
                    : isInjuredTitanLaserToggleOn
                      ? '#38bdf8'
                      : isInjuredHasOrb
                        ? charId === 'injured_titan'
                          ? '#22d3ee'
                          : '#e879f9'
                        : isInjuredAbsorbToggleOn
                          ? charId === 'injured_titan'
                            ? '#38bdf8'
                            : '#c084fc'
                          : isTvmanAbsorbActive
                            ? '#4ade80'
                            : isMafiaSprayToggleOn || isMafiaSpinActive
                              ? '#a3e635'
                              : isMafiaLasersToggleOn
                                ? '#facc15'
                                : isClockTimeStopActive
                                  ? '#cbd5e1'
                                  : isDisabled
                                    ? '#334155'
                                    : accentColor,
                }}
                className={`skill-btn clip-chamfer-sm relative overflow-hidden transition-transform active:scale-95 ${
                  isEightSkills
                    ? 'w-[42px] h-[46px] sm:w-[52px] sm:h-[56px]'
                    : isSevenSkills
                      ? 'w-[45px] h-[48px] sm:w-[58px] sm:h-[60px]'
                      : isSixSkills
                        ? 'w-[50px] h-[50px] sm:w-[62px] sm:h-[62px]'
                        : 'w-[58px] h-[58px] sm:w-[66px] sm:h-[66px]'
                } border-2 flex flex-col items-center justify-center cursor-pointer select-none shadow-[2px_2px_0px_#020617] ${
                  isSpeakerCoreToggleOn ||
                  isInjuredSpeakerCoreToggleOn ||
                  isInjuredSpeakerChannelActive ||
                  isYouAreMineActive ||
                  isExecEnergyBlockToggleOn
                    ? 'ring-2 ring-red-400/60 animate-pulse'
                    : isInjuredTitanLaserToggleOn
                      ? 'ring-2 ring-sky-400/70 animate-pulse'
                      : isInjuredHasOrb
                        ? charId === 'injured_titan'
                          ? 'ring-2 ring-cyan-300/70 animate-pulse'
                          : 'ring-2 ring-fuchsia-400/60 animate-pulse'
                        : isInjuredAbsorbToggleOn
                          ? charId === 'injured_titan'
                            ? 'ring-2 ring-sky-400/60 animate-pulse'
                            : 'ring-2 ring-purple-400/60 animate-pulse'
                          : isTvmanAbsorbActive
                            ? 'ring-2 ring-emerald-400/60 animate-pulse'
                            : isMafiaSprayToggleOn || isMafiaSpinActive
                              ? 'ring-2 ring-lime-400/75 animate-pulse'
                              : isMafiaLasersToggleOn
                                ? 'ring-2 ring-yellow-400/75 animate-pulse'
                                : isClockTimeStopActive
                                  ? 'ring-2 ring-slate-300/60 animate-pulse'
                                  : isDisabled
                                    ? 'opacity-65 cursor-not-allowed'
                                    : 'hover:brightness-125'
                }`}
              >
                {/* Tactical Corner Keycap Badge */}
                <span className="absolute top-0.5 right-1 z-20 font-mono text-[7px] sm:text-[8px] font-black text-slate-400/90 leading-none select-none pointer-events-none">
                  {isBruteAssistUsed ? '1/1' : isInfinite ? '∞' : skill.keyHint}
                </span>

                {/* Cooldown Dark Overlay with Top Laser Edge */}
                {onCooldown && (
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-slate-950/85 pointer-events-none z-10 transition-[height] duration-75"
                    style={{ height: `${pct}%` }}
                  >
                    <div
                      className="absolute top-0 left-0 right-0 h-[1.5px] opacity-90 shadow-[0_0_4px]"
                      style={{ backgroundColor: accentColor }}
                    />
                  </div>
                )}

                {/* Cyber Vector Skill Icon */}
                <div className="relative z-10 transition-transform duration-100 mb-0.5">
                  <SkillIcon
                    id={skill.id}
                    color={accentColor}
                    fallbackEmoji={skill.icon}
                    className={iconSizeClass}
                    active={
                      isToggleActive ||
                      isInjuredSpeakerChannelActive ||
                      isClockTimeStopActive ||
                      isTvmanAbsorbActive ||
                      isMafiaSpinActive
                    }
                  />
                </div>

                {/* Skill Name / Cooldown Status Label */}
                <span
                  className={`relative z-20 text-[8.5px] sm:text-[9.5px] font-black leading-none truncate max-w-[94%] ${
                    onCooldown ? 'text-amber-300 font-mono' : 'text-slate-100 font-display tracking-tight'
                  }`}
                  style={{
                    textShadow: '0 1px 2px #020617',
                  }}
                >
                  {isBruteAssistUsed
                    ? 'Исп.'
                    : isInfinite
                      ? 'Сломана'
                      : isInjuredHasOrb
                        ? 'БРОСИТЬ'
                        : isMafiaSprayToggleOn || isMafiaLasersToggleOn
                          ? 'ВКЛ'
                          : isToggleActive
                            ? 'ВЫКЛ'
                            : isMafiaSpinActive
                              ? `${(hud.mafiaSpinRemaining ?? 0).toFixed(1)}с`
                              : isTvmanAbsorbActive || isInjuredSpeakerChannelActive
                                ? 'АКТИВ'
                                : onCooldown
                                  ? `${cd.toFixed(1)}с`
                                  : isJetpackRestricted
                                    ? 'Блок'
                                    : skill.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
