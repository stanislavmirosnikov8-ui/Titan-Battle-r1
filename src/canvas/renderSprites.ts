import { CharacterId, EnemyId } from '../types/game';
import { getLoadedSprite, LoadedSprite } from './spriteLoader';

export type AttackAnimKind =
  | 'none'
  | 'punch'
  | 'smash'
  | 'lasers'
  | 'orbs'
  | 'shield'
  | 'keyboard'
  | 'sound'
  | 'rtx'
  | 'arm_cannon'
  | 'hammer_swing'
  | 'hammer_throw'
  | 'shoulder_orbs'
  | 'mode_switch'
  | 'scythe_slash'
  | 'scythe_throw'
  | 'scythe_laser'
  | 'sound_blast'
  | 'astro_speed'
  | 'tv_sword_slash'
  | 'tv_sword_slam'
  | 'tv_screen_mode'
  | 'speaker_knife'
  | 'speaker_sound_blast'
  | 'speaker_blasters'
  | 'speaker_spin'
  | 'speaker_jetpack'
  | 'injured_speakerman_punch'
  | 'injured_speakerman_knife_stab'
  | 'injured_speakerman_knife_shot'
  | 'injured_speakerman_blasters'
  | 'clock_yellow_blaster'
  | 'clock_red_blaster'
  | 'clock_green_blaster'
  | 'clock_time_stop'
  | 'clock_shurikens'
  | 'clock_time_skip'
  | 'clock_self_heal'
  | 'mafia_punch'
  | 'mafia_acid_shot'
  | 'mafia_acid_spam'
  | 'mafia_spin'
  | 'flame'
  | 'energy_block';

export interface DetainerHeldOrbVisual {
  slot: 0 | 1 | 2;
  color: string;
  coreColor: string;
}

export interface SpriteRenderOptions {
  angle: number;
  time: number;
  walkPhase?: number;
  isMoving?: boolean;
  hitFlash?: number;
  shieldRatio?: number;
  attackSwing?: number;
  attackKind?: AttackAnimKind;
  castAnim?: number;
  isFlaming?: boolean;
  isDashing?: boolean;
  teleportAlpha?: number;
  acidTelegraph?: number;
  chargeTelegraph?: number;
  laserWindup?: number;
  alphaOverride?: number;
  detainerHeldOrbs?: DetainerHeldOrbVisual[];
  detainerLaserActive?: boolean;
  lobbyAnim?: boolean;
  articulatedKnees?: boolean;
  scaleMultiplier?: number;
  soundScreenActive?: boolean;
  rtxActive?: boolean;
  coreLaserActive?: boolean;
  stompProgress?: number;
  oldGt4Model?: boolean;
  forceSit?: boolean;
  hideShadow?: boolean;
  titanBattleMode?: boolean;
  titanRushActive?: boolean;
  titanHammerSpin?: boolean;
  titanHammerThrown?: boolean;
  titanModeSwitchProgress?: number;
  astroBroken?: boolean;
  astroFallProgress?: number;
  astroRedCombo?: boolean;
  astroLaserActive?: boolean;
  astroBlasterAnim?: number;
  execScytheThrown?: boolean;
  execScytheBroken?: boolean;
  execScytheLaserCharge?: number;
  execScytheLaserActive?: boolean;
  execAstroSpeedActive?: boolean;
  execEnergyBlockActive?: boolean;
  execSoundBlastAnim?: number;
  tvmanSwordLost?: boolean;
  tvmanHandTeleportHideArm?: boolean;
  tvmanScreenMode?: 'red' | 'orange' | 'white';
  tvmanScreenActive?: boolean;
  tvmanCoreLaserActive?: boolean;
  tvmanSpinActive?: boolean;
  tvmanClawAbsorb?: number;
  speakerCoreLaserActive?: boolean;
  speakerJetpackActive?: boolean;
  speakerSpinActive?: boolean;
  speakerSoundBlastProgress?: number;
  speakerKnifeMissing?: boolean;
  juggSpinActive?: boolean;
  juggLaserActive?: boolean;
  juggMegaShotAnim?: number;
  juggRamWindup?: number;
  juggMegaDashActive?: boolean;
  juggStunned?: boolean;
  injuredAbsorbActive?: boolean;
  injuredHeldOrb?: { color: string; coreColor: string } | null;
  clockTimeStopActive?: boolean;
  clockSelfHealActive?: boolean;
  doomSwordGlow?: number;
  doomSwordThrown?: boolean;
  doomSwordSlashAnim?: number;
  doomSlamProgress?: number;
  doomBlasterAnim?: number;
  doomCoreShotAnim?: number;
  doomStunned?: boolean;
  doomRedPhase?: boolean;
  doomIntroSmoke?: number;
  mafiaAcidSprayActive?: boolean;
  mafiaLasersActive?: boolean;
  mafiaSpinActive?: boolean;
}

function lobbyGagProgress(
  time: number,
  offset: number,
  period: number,
  start: number,
  dur: number
): number {
  const phase = (time + offset) % period;
  if (phase < start || phase > start + dur) return 0;
  const u = (phase - start) / dur;
  if (u < 0.2) return Math.sin((u / 0.2) * (Math.PI / 2));
  if (u > 0.8) return Math.sin(((1 - u) / 0.2) * (Math.PI / 2));
  return 1;
}

function drawFastGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha * 0.3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.6;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStarFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.22, -size * 0.22);
  ctx.lineTo(size, 0);
  ctx.lineTo(size * 0.22, size * 0.22);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.22, size * 0.22);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-size * 0.22, -size * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTitanHammerAsset(
  ctx: CanvasRenderingContext2D,
  hammerLoaded: LoadedSprite | undefined,
  size: number,
  rotRad: number,
  glowAlpha = 0,
  glowColor = '#38bdf8'
) {
  ctx.save();
  ctx.rotate(rotRad);
  if (hammerLoaded) {
    // Handle butt is near bottom-left of trimmed sprite (0.24, 0.78), head points top-right (-45 deg).
    // Rotate +Math.PI * 0.25 so rotRad=0 stands hammer upright along -Y axis.
    ctx.rotate(Math.PI * 0.25);
    const scale = size / Math.max(hammerLoaded.width, hammerLoaded.height);
    const dw = hammerLoaded.width * scale;
    const dh = hammerLoaded.height * scale;
    const gripX = dw * 0.24;
    const gripY = dh * 0.78;
    if (glowAlpha > 0.05) {
      drawFastGlow(ctx, dw * 0.72 - gripX, dh * 0.28 - gripY, size * 0.42, glowColor, glowAlpha);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(hammerLoaded.canvas, -gripX, -gripY, dw, dh);
  } else {
    ctx.fillStyle = '#475569';
    ctx.fillRect(-3, -size * 0.75, 6, size * 0.75);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-size * 0.24, -size * 0.92, size * 0.48, size * 0.26);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-size * 0.08, -size * 0.88, size * 0.16, size * 0.18);
  }
  ctx.restore();
}

export function drawHammerProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  spinAngle: number,
  time: number
) {
  const hammerLoaded = getLoadedSprite('titan_hammer');
  ctx.save();
  ctx.translate(x, y);

  // Swirling cyan kinetic trail ring
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#38bdf8';
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.15, spinAngle, spinAngle + Math.PI * 1.35);
  ctx.stroke();

  ctx.strokeStyle = '#e0f2fe';
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.95, spinAngle + Math.PI, spinAngle + Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  drawFastGlow(ctx, 0, 0, radius * 1.35, '#38bdf8', 0.48 + Math.sin(time * 24) * 0.12);

  // Draw hammer centered around its mass center while spinning
  ctx.rotate(spinAngle);
  if (hammerLoaded) {
    const size = radius * 2.25;
    const scale = size / Math.max(hammerLoaded.width, hammerLoaded.height);
    const dw = hammerLoaded.width * scale;
    const dh = hammerLoaded.height * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(hammerLoaded.canvas, -dw * 0.54, -dh * 0.46, dw, dh);
  } else {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawExecutionerScythe(
  ctx: CanvasRenderingContext2D,
  size: number,
  rotRad: number,
  opts: {
    crossForm?: boolean;
    chargeRatio?: number;
    laserActive?: boolean;
    glowAlpha?: number;
    spinAroundCenter?: boolean;
    time: number;
  }
) {
  const crossLoaded = getLoadedSprite('exec_scythe_cross');
  const bladeLoaded = getLoadedSprite('exec_scythe_blade');
  const {
    crossForm = false,
    chargeRatio = 0,
    laserActive = false,
    glowAlpha = 0,
    spinAroundCenter = false,
    time,
  } = opts;

  ctx.save();
  ctx.rotate(rotRad);

  // Reference 128x128 template coords:
  // Left hand grip: (38, 82) -> (0.297, 0.641)
  // Blade socket:   (24, 118) -> (0.188, 0.922)
  // Cross center:   (20, 111) -> (0.156, 0.867)
  // Spin center:    (17, 108) -> (0.133, 0.844)
  const refLoaded = crossForm ? (crossLoaded ?? bladeLoaded) : (bladeLoaded ?? crossLoaded);

  if (refLoaded) {
    const origW = refLoaded.origWidth || 128;
    const origH = refLoaded.origHeight || 128;
    const scaleBoost = crossForm ? 1.08 + chargeRatio * 0.25 + (laserActive ? 0.18 : 0) : 1;
    const s = ((size * scaleBoost) / 0.46) / Math.max(origW, origH);

    const pivotX = (spinAroundCenter ? 0.133 : 0.297) * origW;
    const pivotY = (spinAroundCenter ? 0.844 : 0.641) * origH;

    const headX = ((crossForm ? 0.156 : 0.115) * origW - pivotX) * s;
    const headY = ((crossForm ? 0.867 : 0.855) * origH - pivotY) * s;

    if (glowAlpha > 0.05 || chargeRatio > 0 || laserActive) {
      const pulse = 1 + Math.sin(time * 26) * 0.16;
      drawFastGlow(
        ctx,
        headX,
        headY,
        size * (crossForm ? 0.65 : 0.42) * pulse,
        laserActive ? '#f87171' : '#ef4444',
        Math.max(glowAlpha, chargeRatio, laserActive ? 0.95 : 0)
      );
      if (crossForm && (chargeRatio > 0.2 || laserActive)) {
        drawStarFlare(
          ctx,
          headX,
          headY,
          size * (laserActive ? 0.56 : 0.36 * chargeRatio) * pulse,
          '#fecaca',
          Math.min(1, laserActive ? 0.95 : chargeRatio)
        );
      }
    }

    // Morph flash ring right when scythe transforms into the Cross
    if (crossForm && chargeRatio >= 0.18 && chargeRatio <= 0.45 && !laserActive) {
      const morphU = (chargeRatio - 0.18) / 0.27;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#fecaca';
      ctx.globalAlpha = 1 - morphU;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(headX, headY, size * (0.2 + morphU * 0.52), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.imageSmoothingEnabled = false;

    if (crossForm) {
      // Reinforce dark-crimson shaft from left hand grip to Cross head
      const sx1 = (0.328 * origW - pivotX) * s;
      const sy1 = (0.578 * origH - pivotY) * s;
      const sx2 = (0.195 * origW - pivotX) * s;
      const sy2 = (0.812 * origH - pivotY) * s;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = Math.max(3.5, size * 0.055);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = Math.max(1.5, size * 0.022);
      ctx.stroke();

      if (crossLoaded) {
        const cw = crossLoaded.origWidth || origW;
        const ch = crossLoaded.origHeight || origH;
        const cs = ((size * scaleBoost) / 0.46) / Math.max(cw, ch);
        const cPivotX = (spinAroundCenter ? 0.133 : 0.297) * cw;
        const cPivotY = (spinAroundCenter ? 0.844 : 0.641) * ch;
        ctx.drawImage(
          crossLoaded.canvas,
          (crossLoaded.trimX - cPivotX) * cs,
          (crossLoaded.trimY - cPivotY) * cs,
          crossLoaded.width * cs,
          crossLoaded.height * cs
        );
      }
    } else {
      // Normal Scythe ONLY (shaft from left hand + curved crescent blade, NO cross!)
      const pommelX = (0.344 * origW - pivotX) * s;
      const pommelY = (0.547 * origH - pivotY) * s;
      const sockX = (0.188 * origW - pivotX) * s;
      const sockY = (0.922 * origH - pivotY) * s;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = Math.max(3.8, size * 0.058);
      ctx.beginPath();
      ctx.moveTo(pommelX, pommelY);
      ctx.lineTo(sockX, sockY);
      ctx.stroke();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = Math.max(1.6, size * 0.024);
      ctx.stroke();

      if (bladeLoaded) {
        const bw = bladeLoaded.origWidth || origW;
        const bh = bladeLoaded.origHeight || origH;
        const bs = ((size * scaleBoost) / 0.46) / Math.max(bw, bh);
        const bPivotX = (spinAroundCenter ? 0.133 : 0.297) * bw;
        const bPivotY = (spinAroundCenter ? 0.844 : 0.641) * bh;
        ctx.drawImage(
          bladeLoaded.canvas,
          (bladeLoaded.trimX - bPivotX) * bs,
          (bladeLoaded.trimY - bPivotY) * bs,
          bladeLoaded.width * bs,
          bladeLoaded.height * bs
        );
      }
    }
  } else {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 0.35, size * 0.65);
    ctx.stroke();
    if (!crossForm) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(-size * 0.45, size * 0.55, size * 0.26, -Math.PI * 0.7, Math.PI * 0.2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawScytheProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  spinAngle: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Crimson whirlwind slash rings around spinning scythe
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#ef4444';
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.18, spinAngle, spinAngle + Math.PI * 1.35);
  ctx.stroke();

  ctx.strokeStyle = '#fecaca';
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.94, spinAngle + Math.PI, spinAngle + Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  drawFastGlow(ctx, 0, 0, radius * 1.25, '#ef4444', 0.52 + Math.sin(time * 24) * 0.14);
  drawExecutionerScythe(ctx, radius * 2.05, spinAngle, {
    crossForm: false,
    spinAroundCenter: true,
    glowAlpha: 0.5,
    time,
  });

  ctx.restore();
}

function drawSpeakerKnifeAsset(
  ctx: CanvasRenderingContext2D,
  size: number,
  rotRad: number,
  glowAlpha = 0,
  time = 0
) {
  const knifeLoaded = getLoadedSprite('speakerman_knife');
  ctx.save();
  ctx.rotate(rotRad);
  if (knifeLoaded) {
    // Source sprite blade points LEFT (-X) and handle is on RIGHT (+X).
    // Mirror horizontally so handle grip is at origin and blade extends toward +X.
    ctx.scale(-1, 1);
    const scale = size / Math.max(knifeLoaded.width, knifeLoaded.height);
    const dw = knifeLoaded.width * scale;
    const dh = knifeLoaded.height * scale;
    const gripX = dw * 0.82;
    const gripY = dh * 0.54;
    if (glowAlpha > 0.05) {
      drawFastGlow(ctx, dw * 0.16 - gripX, dh * 0.45 - gripY, size * 0.36, '#ef4444', glowAlpha);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(knifeLoaded.canvas, -gripX, -gripY, dw, dh);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-size * 0.15, -3, size * 0.25, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(size * 0.08, -7, 6, 14);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(size * 0.14, -5);
    ctx.lineTo(size * 0.85, 0);
    ctx.lineTo(size * 0.14, 5);
    ctx.closePath();
    ctx.fill();
  }
  if (glowAlpha > 0.35 && time >= 0) {
    drawStarFlare(ctx, size * 0.72, 0, size * 0.2, '#fecaca', glowAlpha * 0.8);
  }
  ctx.restore();
}

export function drawSpeakerKnifeEmbedded(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  targetRadius: number,
  time: number,
  opts?: { offsetX?: number; offsetY?: number; angle?: number; isEye?: boolean }
) {
  const knifeLoaded = getLoadedSprite('speakerman_knife');
  const isEye = !!opts?.isEye;
  const wx = targetX + (opts?.offsetX ?? -targetRadius * (isEye ? 0.08 : 0.14));
  const wy = targetY + (opts?.offsetY ?? -targetRadius * (isEye ? 0.56 : 0.08));
  const quiver = Math.sin(time * (isEye ? 42 : 34)) * (isEye ? 0.06 : 0.04);
  const bleedPulse = 0.65 + Math.sin(time * (isEye ? 18 : 14)) * 0.28;

  ctx.save();
  ctx.translate(wx, wy);
  // Wound bleed glow
  drawFastGlow(ctx, 0, 0, targetRadius * (isEye ? 0.58 : 0.45), isEye ? '#ef4444' : '#dc2626', bleedPulse * 0.9);
  if (isEye) {
    drawStarFlare(ctx, 0, 0, targetRadius * 0.34 * bleedPulse, '#fecaca', 0.85);
  }
  ctx.rotate((opts?.angle ?? (isEye ? 2.15 : 2.48)) + quiver);
  if (knifeLoaded) {
    const size = Math.max(44, targetRadius * (isEye ? 1.24 : 1.18));
    const scale = size / Math.max(knifeLoaded.width, knifeLoaded.height);
    const dw = knifeLoaded.width * scale;
    const dh = knifeLoaded.height * scale;
    ctx.imageSmoothingEnabled = false;
    // Tip (left edge of sprite, x=0.14*dw) buried right into wound center (0,0)
    ctx.drawImage(knifeLoaded.canvas, -dw * 0.16, -dh * 0.46, dw, dh);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, -4, 34, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(30, -8, 6, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, -3, 14, 6);
  }
  ctx.restore();
}

export function drawSpeakerKnifeProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  time: number
) {
  const knifeLoaded = getLoadedSprite('speakerman_knife');
  ctx.save();
  ctx.translate(x, y);
  drawFastGlow(ctx, 0, 0, radius * 2.2, '#ef4444', 0.72 + Math.sin(time * 30) * 0.16);
  // Point blade tip (left edge of sprite) along flight direction `angle`
  ctx.rotate(angle + Math.PI);
  if (knifeLoaded) {
    const size = Math.max(48, radius * 3.8);
    const scale = size / Math.max(knifeLoaded.width, knifeLoaded.height);
    const dw = knifeLoaded.width * scale;
    const dh = knifeLoaded.height * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(knifeLoaded.canvas, -dw * 0.5, -dh * 0.5, dw, dh);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-20, -4, 28, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(6, -8, 6, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(12, -3, 12, 6);
  }
  ctx.restore();
}

export function getHeroCoreOffsetY(radius: number): number {
  return -radius * 0.31;
}

function toWorldPoint(
  originX: number,
  originY: number,
  facingLeft: boolean,
  tilt: number,
  lx: number,
  ly: number
): { x: number; y: number } {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const rx = lx * c - ly * s;
  const ry = lx * s + ly * c;
  return {
    x: originX + (facingLeft ? -rx : rx),
    y: originY + ry,
  };
}

function computeHeroPose(
  charId: CharacterId,
  opts: {
    angle: number;
    time: number;
    walkPhase: number;
    isMoving: boolean;
    attackSwing: number;
    attackKind: AttackAnimKind;
    castAnim: number;
    isFlaming: boolean;
    isDashing: boolean;
    lobbyAnim: boolean;
    stompProgress?: number;
    soundScreenActive?: boolean;
    rtxActive?: boolean;
    coreLaserActive?: boolean;
    forceSit?: boolean;
    titanBattleMode?: boolean;
    titanRushActive?: boolean;
    titanHammerSpin?: boolean;
    titanHammerThrown?: boolean;
    titanModeSwitchProgress?: number;
    execScytheThrown?: boolean;
    execScytheBroken?: boolean;
    execScytheLaserCharge?: number;
    execScytheLaserActive?: boolean;
    execAstroSpeedActive?: boolean;
    execEnergyBlockActive?: boolean;
    execSoundBlastAnim?: number;
    tvmanSwordLost?: boolean;
    tvmanHandTeleportHideArm?: boolean;
    tvmanScreenMode?: 'red' | 'orange' | 'white';
    tvmanScreenActive?: boolean;
    tvmanCoreLaserActive?: boolean;
    tvmanSpinActive?: boolean;
    tvmanClawAbsorb?: number;
    speakerCoreLaserActive?: boolean;
    speakerJetpackActive?: boolean;
    speakerSpinActive?: boolean;
    speakerSoundBlastProgress?: number;
    injuredAbsorbActive?: boolean;
    clockTimeStopActive?: boolean;
    clockSelfHealActive?: boolean;
  }
) {
  const {
    angle,
    time,
    walkPhase,
    isMoving,
    attackSwing,
    attackKind,
    castAnim,
    isFlaming,
    isDashing,
    lobbyAnim,
    stompProgress = 0,
    soundScreenActive = false,
    rtxActive = false,
    coreLaserActive = false,
    forceSit = false,
    titanBattleMode = false,
    titanRushActive = false,
    titanHammerSpin = false,
    titanModeSwitchProgress = 0,
    execScytheLaserCharge = 0,
    execScytheLaserActive = false,
    execAstroSpeedActive = false,
    execEnergyBlockActive = false,
    execSoundBlastAnim = 0,
    tvmanSpinActive = false,
    tvmanScreenActive = false,
    tvmanCoreLaserActive = false,
    tvmanClawAbsorb = 0,
    speakerCoreLaserActive = false,
    speakerJetpackActive = false,
    speakerSpinActive = false,
    speakerSoundBlastProgress = 0,
    injuredAbsorbActive = false,
    clockTimeStopActive = false,
    clockSelfHealActive = false,
  } = opts;
  const facingLeft = Math.cos(angle) < -0.05;
  let stepBounce = isMoving ? Math.abs(Math.sin(walkPhase)) * 6 : 0;
  if (charId === 'executioner' && isMoving && !isDashing) {
    stepBounce = Math.pow(Math.abs(Math.sin(walkPhase)), 0.72) * (execAstroSpeedActive ? 11.5 : 8.5);
  }
  if (charId === 'pcman' && soundScreenActive) {
    stepBounce += Math.abs(Math.sin(time * 14)) * 3.5;
  }
  if (charId === 'titan' && titanRushActive) {
    stepBounce = 10 + Math.sin(time * 13) * 3.5;
  } else if (charId === 'titan' && titanHammerSpin) {
    stepBounce = 4 + Math.abs(Math.sin(time * 18)) * 4;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSpinActive) {
    stepBounce = 22 + Math.sin(time * 20) * 5;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerJetpackActive) {
    stepBounce = 13 + Math.sin(time * 14) * 3.5;
  } else if (charId === 'tvman' && tvmanSpinActive) {
    stepBounce = 5 + Math.abs(Math.sin(time * 18)) * 4;
  } else if (charId === 'tvman' && attackKind === 'tv_sword_slam' && attackSwing > 0) {
    const prog = 1 - attackSwing;
    if (prog < 0.45) {
      stepBounce = Math.sin((prog / 0.45) * (Math.PI / 2)) * 34;
    } else if (prog < 0.65) {
      const u = (prog - 0.45) / 0.2;
      stepBounce = 34 * (1 - u * u);
    }
  }

  const lobbyTvEmote =
    lobbyAnim && charId === 'tvman' ? lobbyGagProgress(time, 1.5, 6.2, 1.1, 2.8) : 0;
  const lobbyInjuredEmote =
    lobbyAnim && charId === 'injured_tvman' ? lobbyGagProgress(time, 1.2, 6.2, 1.0, 2.8) : 0;
  const lobbySpeakerGroove =
    lobbyAnim && (charId === 'speakerman' || charId === 'injured_speakerman') ? lobbyGagProgress(time, 0.5, 5.8, 0.9, 2.7) : 0;
  const lobbyClockEmote =
    lobbyAnim && charId === 'clockman' ? lobbyGagProgress(time, 1.1, 6.0, 1.0, 2.7) : 0;

  if (lobbySpeakerGroove > 0) {
    stepBounce = 14 * lobbySpeakerGroove + Math.sin(time * 13) * 2.5 * lobbySpeakerGroove;
  } else if (
    (charId === 'speakerman' || charId === 'injured_speakerman') &&
    !isMoving &&
    !isDashing &&
    !speakerSpinActive &&
    !speakerJetpackActive &&
    speakerSoundBlastProgress === 0 &&
    attackSwing === 0
  ) {
    // Rhythmic bass groove bounce when Speaker Man stands idle
    stepBounce = Math.pow(Math.max(0, Math.sin(time * 5.2)), 2) * 3.0;
  }

  const swingWave = attackSwing > 0 ? Math.sin(attackSwing * Math.PI) : 0;
  const castWave = castAnim > 0 ? Math.sin(castAnim * Math.PI) : 0;

  let bodyLean = 0;
  if (isDashing || (charId === 'titan' && titanRushActive)) bodyLean = titanRushActive ? 0.32 : 0.28;
  else if (charId === 'executioner' && (execScytheLaserCharge > 0 || execScytheLaserActive)) {
    bodyLean = execScytheLaserActive ? -0.14 : -0.1 * execScytheLaserCharge;
  } else if (charId === 'executioner' && attackKind === 'scythe_slash' && attackSwing > 0) {
    const prog = 1 - attackSwing;
    if (prog < 0.28) {
      bodyLean = -0.25 * (prog / 0.28);
    } else {
      const u = (prog - 0.28) / 0.72;
      const snap = 1 - Math.pow(1 - u, 2.2);
      bodyLean = (-0.25 + snap * 0.64) * Math.max(0, 1 - Math.max(0, u - 0.75) / 0.25);
    }
  } else if (charId === 'executioner' && attackKind === 'punch' && attackSwing > 0) {
    bodyLean = 0.28 * swingWave;
  } else if (charId === 'executioner' && execSoundBlastAnim > 0) {
    bodyLean = -0.14 * Math.sin(execSoundBlastAnim * Math.PI);
  } else if (charId === 'executioner' && execEnergyBlockActive) {
    bodyLean = 0.09 + Math.sin(time * 16) * 0.015;
  } else if (charId === 'executioner' && execAstroSpeedActive) {
    bodyLean = isMoving ? 0.26 + Math.sin(walkPhase * 2) * 0.04 : 0.08;
  } else if (charId === 'executioner' && isMoving) {
    bodyLean = 0.13 + Math.sin(walkPhase * 2) * 0.045;
  } else if (charId === 'pcman' && stompProgress > 0) {
    if (stompProgress < 0.30) {
      bodyLean = 0.08;
    } else if (stompProgress < 0.375) {
      const u = (stompProgress - 0.30) / 0.075;
      bodyLean = -0.15 * u;
    } else if (stompProgress < 0.62) {
      const u = 1 - (stompProgress - 0.375) / 0.245;
      bodyLean = 0.28 * Math.max(0, u);
    }
  } else if (charId === 'titan' && titanHammerSpin) {
    bodyLean = 0.14;
  } else if (charId === 'tvman' && tvmanSpinActive) {
    bodyLean = 0.14;
  } else if ((charId === 'tvman' || charId === 'injured_tvman') && tvmanCoreLaserActive) {
    bodyLean = -0.14;
  } else if ((charId === 'injured_tvman' || charId === 'injured_titan') && injuredAbsorbActive) {
    bodyLean = -0.07 + Math.sin(time * 8) * 0.02;
  } else if (charId === 'tvman' && tvmanScreenActive) {
    bodyLean = -0.06 + Math.sin(time * 8) * 0.02;
  } else if (charId === 'tvman' && attackKind === 'tv_sword_slash' && attackSwing > 0) {
    const prog = 1 - attackSwing;
    bodyLean = prog < 0.28 ? -0.2 * (prog / 0.28) : 0.32 * Math.sin(((prog - 0.28) / 0.72) * Math.PI);
  } else if (charId === 'tvman' && attackKind === 'tv_sword_slam' && attackSwing > 0) {
    const prog = 1 - attackSwing;
    bodyLean = prog < 0.42 ? -0.22 * (prog / 0.42) : 0.36 * Math.max(0, 1 - (prog - 0.42) / 0.58);
  } else if (charId === 'titan' && attackKind === 'hammer_swing' && attackSwing > 0) {
    // Windup lean back -> heavy slam lean forward
    bodyLean = attackSwing > 0.65 ? -0.2 * ((attackSwing - 0.65) / 0.35) : 0.34 * Math.sin((1 - attackSwing) * Math.PI);
  } else if (charId === 'titan' && attackKind === 'hammer_throw' && castAnim > 0) {
    bodyLean = 0.28 * castWave;
  } else if (charId === 'titan' && attackKind === 'arm_cannon' && castAnim > 0) {
    bodyLean = -0.09 * castWave;
  } else if (attackSwing > 0) bodyLean = swingWave * (attackKind === 'smash' ? 0.3 : charId === 'pcman' ? 0.26 : 0.22);
  else if (isFlaming) bodyLean = -0.11;
  else if (charId === 'pcman' && coreLaserActive) bodyLean = -0.14;
  else if (castAnim > 0 && (attackKind === 'lasers' || attackKind === 'shoulder_orbs')) {
    bodyLean = charId === 'titan' ? -0.09 : charId === 'pcman' ? -0.14 : 0;
  } else if (charId === 'pcman' && rtxActive) bodyLean = isMoving ? 0.28 : 0.12;
  else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSpinActive) bodyLean = 0.16;
  else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSoundBlastProgress > 0) {
    if (speakerSoundBlastProgress < 0.19) {
      bodyLean = -0.18 * (speakerSoundBlastProgress / 0.19);
    } else if (speakerSoundBlastProgress < 0.30) {
      const u = (speakerSoundBlastProgress - 0.19) / 0.11;
      bodyLean = -0.18 + u * 0.40;
    } else {
      bodyLean = 0.22 * (1 - (speakerSoundBlastProgress - 0.30) / 0.70);
    }
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerCoreLaserActive) {
    bodyLean = -0.14;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && (attackKind === 'speaker_knife' || attackKind === 'injured_speakerman_knife_stab' || attackKind === 'injured_speakerman_knife_shot') && attackSwing > 0) {
    const prog = 1 - attackSwing;
    bodyLean = prog < 0.26 ? -0.22 * (prog / 0.26) : 0.35 * Math.sin(((prog - 0.26) / 0.74) * Math.PI);
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerJetpackActive) {
    bodyLean = isMoving ? 0.3 : 0.14;
  } else if (charId === 'clockman' && attackKind === 'clock_time_stop' && castAnim > 0) {
    bodyLean = -0.14 * castWave;
  } else if (charId === 'clockman' && (clockSelfHealActive || clockTimeStopActive)) {
    bodyLean = -0.05 + Math.sin(time * 7) * 0.02;
  } else if (lobbyTvEmote > 0) {
    bodyLean = -0.08 * lobbyTvEmote;
  } else if (lobbyClockEmote > 0) {
    bodyLean = -0.06 * lobbyClockEmote;
  } else if (lobbyInjuredEmote > 0) {
    bodyLean = -0.06 * lobbyInjuredEmote;
  } else if (lobbySpeakerGroove > 0) {
    bodyLean = Math.sin(time * 6.5) * 0.11 * lobbySpeakerGroove;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && !isMoving && !isDashing && !speakerCoreLaserActive && attackSwing === 0) {
    bodyLean = Math.sin(time * 2.6) * 0.035;
  } else if (isMoving) bodyLean = 0.06;

  const lobbySit = forceSit
    ? 1
    : lobbyAnim && charId === 'videotaper'
      ? lobbyGagProgress(time, 0.8, 6.4, 1.1, 3.0)
      : 0;
  const lobbyScratch =
    lobbyAnim && charId === 'brute' ? lobbyGagProgress(time, 2.3, 6.8, 1.3, 2.8) : 0;
  const lobbyFlex =
    lobbyAnim && (charId === 'titan' || charId === 'injured_titan')
      ? lobbyGagProgress(time, 3.8, 7.0, 1.4, 2.6)
      : 0;
  const lobbyType =
    lobbyAnim && charId === 'pcman' ? lobbyGagProgress(time, 1.0, 5.8, 0.8, 3.2) : 0;
  const lobbyExecLift =
    lobbyAnim && charId === 'executioner' ? lobbyGagProgress(time, 1.6, 6.4, 1.2, 2.6) : 0;

  const armWalk = isMoving ? Math.sin(walkPhase) * 0.38 : Math.sin(time * 2.5) * 0.05;

  let backArmAngle = armWalk;
  let frontArmAngle = -armWalk;
  let frontArmThrust = 0;
  let backArmThrust = 0;

  if (isDashing || (charId === 'titan' && titanRushActive)) {
    backArmAngle = 0.62;
    frontArmAngle = 0.52;
  } else if (charId === 'titan' && titanModeSwitchProgress > 0) {
    // Reaching behind back to pull out / sheathe hammer
    const reach = Math.sin(titanModeSwitchProgress * Math.PI);
    backArmAngle = 0.45 * reach;
    frontArmAngle = -2.35 * reach + -0.35 * (1 - reach);
  } else if (charId === 'titan' && titanHammerSpin) {
    backArmAngle = 0.72;
    frontArmAngle = -1.42;
    frontArmThrust = 10;
  } else if (charId === 'titan' && attackKind === 'hammer_swing' && attackSwing > 0) {
    // attackSwing goes 1.0 -> 0.0: first windup back high (-2.35), then slam forward (+0.32)
    const prog = 1 - attackSwing;
    if (prog < 0.35) {
      const u = prog / 0.35;
      frontArmAngle = -0.35 - u * 2.05;
      backArmAngle = 0.35 * u;
    } else {
      const u = (prog - 0.35) / 0.65;
      frontArmAngle = -2.4 + u * 2.8;
      frontArmThrust = 14 * Math.sin(u * Math.PI);
      backArmAngle = 0.55 * (1 - u);
    }
  } else if (charId === 'titan' && attackKind === 'hammer_throw' && castAnim > 0) {
    backArmAngle = 0.65 * castWave;
    frontArmAngle = -1.65 * castWave;
    frontArmThrust = 16 * castWave;
  } else if (charId === 'titan' && attackKind === 'arm_cannon' && castAnim > 0) {
    const localAim = facingLeft ? Math.atan2(Math.sin(angle), -Math.cos(angle)) : angle;
    const aimArm = localAim - Math.PI / 2 - bodyLean;
    backArmAngle = 0.25 * castWave;
    frontArmAngle = aimArm;
    frontArmThrust = -8 * Math.max(0, castAnim - 0.35); // Kickback recoil!
  } else if (charId === 'titan' && attackKind === 'shoulder_orbs' && castAnim > 0) {
    backArmAngle = 0.32 * castWave;
    frontArmAngle = titanBattleMode ? -0.45 : -0.32 * castWave;
  } else if (charId === 'pcman' && stompProgress > 0) {
    if (stompProgress < 0.30) {
      backArmAngle = 0.28;
      frontArmAngle = -1.95 + Math.sin(time * 42) * 0.22;
      frontArmThrust = 9;
    } else if (stompProgress < 0.62) {
      const flare = stompProgress < 0.375 ? (stompProgress - 0.30) / 0.075 : Math.max(0, 1 - (stompProgress - 0.375) / 0.245);
      backArmAngle = 0.95 * flare;
      frontArmAngle = -0.95 * flare;
    }
  } else if (isFlaming) {
    backArmAngle = 0.48 + Math.sin(time * 18) * 0.06;
    frontArmAngle = -0.48 - Math.sin(time * 18) * 0.06;
  } else if (attackKind === 'punch' && attackSwing > 0) {
    if (charId === 'injured_tvman' || charId === 'injured_titan') {
      backArmAngle = -1.65 * swingWave;
      backArmThrust = 26 * swingWave;
      frontArmAngle = 0.65 * swingWave;
    } else if (charId === 'pcman') {
      backArmAngle = 0.72 * swingWave;
      frontArmAngle = -1.68 * swingWave;
      frontArmThrust = 26 * swingWave;
    } else if (charId === 'titan') {
      backArmAngle = 0.65 * swingWave;
      frontArmAngle = -1.62 * swingWave;
      frontArmThrust = 24 * swingWave;
    } else if (charId === 'executioner') {
      backArmAngle = 0.78 * swingWave;
      frontArmAngle = -1.78 * swingWave;
      frontArmThrust = 28 * swingWave;
    } else {
      backArmAngle = 0.55 * swingWave;
      frontArmAngle = -1.55 * swingWave;
      frontArmThrust = 22 * swingWave;
    }
  } else if (attackKind === 'smash' && attackSwing > 0) {
    backArmAngle = -1.25 * swingWave;
    frontArmAngle = -1.45 * swingWave;
    frontArmThrust = 18 * swingWave;
    backArmThrust = 12 * swingWave;
  } else if ((attackKind === 'lasers' && castAnim > 0) || (charId === 'pcman' && coreLaserActive)) {
    if (charId === 'videotaper') {
      const localAim = facingLeft ? Math.atan2(Math.sin(angle), -Math.cos(angle)) : angle;
      const aimArm = localAim - Math.PI / 2 - bodyLean;
      backArmAngle = aimArm;
      frontArmAngle = aimArm;
    } else if (charId === 'pcman') {
      const vib = Math.sin(time * 34) * 0.045;
      backArmAngle = 0.82 + vib;
      frontArmAngle = -0.82 - vib;
    } else if (charId === 'injured_tvman') {
      const vib = Math.sin(time * 36) * 0.04;
      backArmAngle = 0.68 + vib;
      frontArmAngle = -0.68 - vib;
    } else if (charId === 'injured_titan') {
      const localAim = facingLeft ? Math.atan2(Math.sin(angle), -Math.cos(angle)) : angle;
      const aimArm = localAim - Math.PI / 2 - bodyLean;
      const vib = Math.sin(time * 36) * 0.035;
      backArmAngle = aimArm * 0.85 + vib;
      backArmThrust = 10;
      frontArmAngle = 0.25 - vib;
    } else {
      backArmAngle = 0.22 * castWave;
      frontArmAngle = -0.22 * castWave;
    }
  } else if (charId === 'pcman' && soundScreenActive) {
    const pulse = Math.sin(time * 14) * 0.12;
    backArmAngle = 0.95 + pulse;
    frontArmAngle = -0.95 - pulse;
  } else if (charId === 'pcman' && rtxActive) {
    backArmAngle = isMoving ? 0.68 + Math.sin(walkPhase) * 0.16 : 0.42;
    frontArmAngle = isMoving ? 0.45 - Math.sin(walkPhase) * 0.16 : 0.28;
  } else if (attackKind === 'orbs' && castAnim > 0) {
    if (charId === 'injured_tvman') {
      const localAim = facingLeft ? Math.atan2(Math.sin(angle), -Math.cos(angle)) : angle;
      const aimArm = localAim - Math.PI / 2 - bodyLean;
      backArmAngle = aimArm;
      backArmThrust = -9 * Math.max(0, castAnim - 0.35);
      frontArmAngle = 0.35 * castWave;
    } else {
      backArmAngle = -0.95 * castWave;
      frontArmAngle = -1.05 * castWave;
      frontArmThrust = 10 * castWave;
      backArmThrust = 8 * castWave;
    }
  } else if (attackKind === 'shield' && castAnim > 0) {
    backArmAngle = 1.15 * castWave;
    frontArmAngle = -1.15 * castWave;
  } else if (lobbySit > 0) {
    backArmAngle = -0.45 * lobbySit + Math.sin(time * 6) * 0.06 * lobbySit;
    frontArmAngle = -0.35 * lobbySit - Math.sin(time * 6) * 0.06 * lobbySit;
  } else if (lobbyScratch > 0) {
    backArmAngle = 0.22 * lobbyScratch;
    frontArmAngle = -2.25 * lobbyScratch + Math.sin(time * 18) * 0.16 * lobbyScratch;
  } else if (lobbyFlex > 0) {
    backArmAngle = 1.05 * lobbyFlex;
    frontArmAngle = -1.05 * lobbyFlex;
  } else if (lobbyType > 0) {
    backArmAngle = 0.22 * lobbyType;
    frontArmAngle = -1.95 * lobbyType + Math.sin(time * 26) * 0.16 * lobbyType;
    frontArmThrust = 10 * lobbyType;
  } else if (charId === 'executioner' && (execScytheLaserCharge > 0 || execScytheLaserActive)) {
    // Raise Left-Hand Scythe overhead/forward as it morphs into Cross and fires giant laser
    const raise = execScytheLaserActive ? 1 : Math.min(1, execScytheLaserCharge * 1.4);
    backArmAngle =
      (execScytheLaserActive ? -2.28 + Math.sin(time * 28) * 0.04 : -2.38 * raise) +
      0.08 * (1 - raise);
    backArmThrust = 10 * raise;
    frontArmAngle = -0.38 * raise;
  } else if (charId === 'executioner' && execEnergyBlockActive) {
    // Hold Left-Hand Scythe outstretched forward spinning rapidly as a crimson energy shield
    backArmAngle = -1.44 + Math.sin(time * 24) * 0.035;
    backArmThrust = 18;
    frontArmAngle = -0.42 + Math.sin(time * 14) * 0.04;
    frontArmThrust = -4;
  } else if (charId === 'executioner' && attackKind === 'scythe_slash' && attackSwing > 0) {
    // Epic Left-hand reaper overhead coil-back -> explosive 268° forward cleave!
    const prog = 1 - attackSwing;
    if (prog < 0.28) {
      const u = prog / 0.28;
      backArmAngle = 0.14 + u * 2.58;
      frontArmAngle = -0.55 * u;
    } else {
      const u = (prog - 0.28) / 0.72;
      const snap = 1 - Math.pow(1 - u, 2.2);
      backArmAngle = 2.72 - snap * 4.68;
      backArmThrust = 22 * Math.sin(u * Math.PI);
      frontArmAngle = -0.55 + snap * 1.4;
    }
  } else if (charId === 'executioner' && attackKind === 'scythe_throw' && castAnim > 0) {
    // Left-hand whip throw forward
    backArmAngle = -1.75 * castWave + 0.08 * (1 - castWave);
    backArmThrust = 16 * castWave;
    frontArmAngle = 0.45 * castWave;
  } else if (charId === 'executioner' && execSoundBlastAnim > 0) {
    const wave = Math.sin(execSoundBlastAnim * Math.PI);
    backArmAngle = 0.82 * wave;
    frontArmAngle = -0.82 * wave;
  } else if (charId === 'tvman' && tvmanSpinActive) {
    backArmAngle = 1.18;
    backArmThrust = 10;
    frontArmAngle = -1.18;
    frontArmThrust = 6;
  } else if (charId === 'tvman' && tvmanCoreLaserActive) {
    const vib = Math.sin(time * 36) * 0.04;
    backArmAngle = 0.68 + vib;
    frontArmAngle = -0.68 - vib;
  } else if (charId === 'tvman' && tvmanScreenActive) {
    const pulse = Math.sin(time * 12) * 0.08;
    backArmAngle = 0.52 + pulse;
    frontArmAngle = -0.52 - pulse;
  } else if (charId === 'tvman' && attackKind === 'tv_sword_slash' && attackSwing > 0) {
    const prog = 1 - attackSwing;
    if (prog < 0.26) {
      const u = prog / 0.26;
      backArmAngle = 0.15 + u * 1.45;
      frontArmAngle = -0.45 * u;
    } else {
      const u = (prog - 0.26) / 0.74;
      const snap = 1 - Math.pow(1 - u, 2.2);
      backArmAngle = 1.6 - snap * 3.25;
      backArmThrust = 20 * Math.sin(u * Math.PI);
      frontArmAngle = -0.45 + snap * 0.95;
    }
  } else if (charId === 'tvman' && attackKind === 'tv_sword_slam' && attackSwing > 0) {
    const prog = 1 - attackSwing;
    if (prog < 0.45) {
      const u = prog / 0.45;
      backArmAngle = u * 2.5;
      frontArmAngle = -u * 2.1;
    } else {
      const u = (prog - 0.45) / 0.55;
      const slamU = Math.min(1, u * 1.8);
      backArmAngle = 2.5 - slamU * 3.75;
      backArmThrust = 16 * Math.sin(slamU * Math.PI);
      frontArmAngle = -2.1 + slamU * 2.55;
    }
  } else if (charId === 'titan' && titanBattleMode) {
    // Ready battle stance gripping hammer in front arm
    frontArmAngle = -0.36 + Math.sin(time * 2.5) * 0.04;
  } else if (charId === 'executioner') {
    if (lobbyExecLift > 0) {
      backArmAngle = 0.08 + 1.05 * lobbyExecLift;
      frontArmAngle = -0.22 * lobbyExecLift;
    } else if (isMoving) {
      const amp = execAstroSpeedActive ? 0.34 : 0.24;
      backArmAngle = 0.24 + Math.sin(walkPhase) * amp;
      frontArmAngle = -Math.sin(walkPhase) * (execAstroSpeedActive ? 0.64 : 0.54);
    } else {
      backArmAngle = 0.12 + Math.sin(time * 2.5) * 0.045;
    }
  } else if (charId === 'tvman') {
    if (lobbyTvEmote > 0) {
      // Menacing Sword Flourish + Screen Threat pose
      backArmAngle = 1.75 * lobbyTvEmote;
      backArmThrust = 8 * lobbyTvEmote;
      frontArmAngle = 0.45 * lobbyTvEmote;
    } else if (!isMoving && !isDashing && attackSwing === 0 && castAnim === 0) {
      // Distinct asymmetric swordsman guard idle
      backArmAngle = 0.24 + Math.sin(time * 1.6) * 0.035;
      frontArmAngle = 0.06 - Math.sin(time * 1.6) * 0.02;
    }
  } else if (charId === 'injured_tvman' && tvmanCoreLaserActive) {
    const vib = Math.sin(time * 36) * 0.04;
    backArmAngle = 0.68 + vib;
    frontArmAngle = -0.68 - vib;
  } else if (charId === 'injured_tvman' && (injuredAbsorbActive || tvmanClawAbsorb > 0)) {
    backArmAngle = 0.65 + Math.sin(time * 10) * 0.05;
    frontArmAngle = -0.65 - Math.sin(time * 10) * 0.05;
  } else if (charId === 'injured_tvman') {
    if (lobbyInjuredEmote > 0) {
      backArmAngle = -1.35 * lobbyInjuredEmote;
      backArmThrust = 8 * lobbyInjuredEmote;
      frontArmAngle = 0.48 * lobbyInjuredEmote;
    } else if (!isMoving && !isDashing && attackSwing === 0 && castAnim === 0) {
      backArmAngle = 0.16 + Math.sin(time * 1.8) * 0.04;
      frontArmAngle = -0.14 - Math.sin(time * 1.8) * 0.03;
    }
  } else if (charId === 'injured_titan' && (injuredAbsorbActive || tvmanClawAbsorb > 0)) {
    const localAim = facingLeft ? Math.atan2(Math.sin(angle), -Math.cos(angle)) : angle;
    backArmAngle = (localAim - Math.PI / 2 - bodyLean) * 0.75 + Math.sin(time * 12) * 0.06;
    backArmThrust = 14;
    frontArmAngle = 0.28 - Math.sin(time * 10) * 0.04;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSpinActive) {
    backArmAngle = 1.28;
    frontArmAngle = -1.28;
    backArmThrust = 8;
    frontArmThrust = 8;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSoundBlastProgress > 0) {
    if (speakerSoundBlastProgress < 0.19) {
      // Phase 1: cross both arms high over head
      const u = speakerSoundBlastProgress / 0.19;
      backArmAngle = 2.52 * u;
      frontArmAngle = -2.52 * u;
    } else if (speakerSoundBlastProgress < 0.30) {
      // Phase 2: snap arms sharply down & wide!
      const u = (speakerSoundBlastProgress - 0.19) / 0.11;
      const snap = 1 - Math.pow(1 - u, 2.4);
      backArmAngle = 2.52 - snap * 3.12;
      frontArmAngle = -2.52 + snap * 3.12;
      backArmThrust = 10 * snap;
      frontArmThrust = 10 * snap;
    } else {
      const u = (speakerSoundBlastProgress - 0.30) / 0.70;
      const vib = Math.sin(time * 32) * 0.08 * (1 - u);
      backArmAngle = -0.60 * (1 - u * 0.65) + vib;
      frontArmAngle = 0.60 * (1 - u * 0.65) - vib;
    }
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && (attackKind === 'speaker_knife' || attackKind === 'injured_speakerman_knife_stab' || attackKind === 'injured_speakerman_knife_shot') && attackSwing > 0) {
    const prog = 1 - attackSwing;
    if (prog < 0.25) {
      const u = prog / 0.25;
      backArmAngle = 0.45 * u;
      frontArmAngle = -2.15 * u;
    } else {
      const u = (prog - 0.25) / 0.75;
      const snap = 1 - Math.pow(1 - u, 2.2);
      frontArmAngle = -2.15 + snap * 1.45;
      frontArmThrust = 26 * Math.sin(u * Math.PI);
      backArmAngle = 0.55 * (1 - u);
    }
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && (attackKind === 'speaker_blasters' || attackKind === 'injured_speakerman_blasters') && castAnim > 0) {
    const localAim = facingLeft ? Math.atan2(Math.sin(angle), -Math.cos(angle)) : angle;
    const aimArm = localAim - Math.PI / 2 - bodyLean;
    backArmAngle = aimArm;
    frontArmAngle = aimArm;
    const recoil = -8 * Math.max(0, castAnim - 0.25);
    backArmThrust = recoil;
    frontArmThrust = recoil;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerCoreLaserActive) {
    const vib = Math.sin(time * 34) * 0.045;
    backArmAngle = 0.76 + vib;
    frontArmAngle = -0.76 - vib;
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerJetpackActive) {
    backArmAngle = 0.65;
    frontArmAngle = 0.54;
  } else if (charId === 'speakerman' || charId === 'injured_speakerman') {
    if (lobbySpeakerGroove > 0) {
      // Jetpack hop + raised twirling knife & pumping blaster arm
      frontArmAngle = -1.72 * lobbySpeakerGroove + Math.sin(time * 14) * 0.18 * lobbySpeakerGroove;
      frontArmThrust = 6 * lobbySpeakerGroove;
      backArmAngle = 0.78 * lobbySpeakerGroove - Math.sin(time * 14) * 0.16 * lobbySpeakerGroove;
    } else if (!isMoving && !isDashing && attackSwing === 0 && castAnim === 0) {
      // Energetic cocked blaster guard bouncing to the beat
      backArmAngle = -0.22 + Math.sin(time * 5.2) * 0.085;
      frontArmAngle = 0.22 - Math.sin(time * 5.2 + 0.4) * 0.085;
    }
  } else if (charId === 'clockman') {
    if (
      (attackKind === 'clock_yellow_blaster' ||
        attackKind === 'clock_red_blaster' ||
        attackKind === 'clock_green_blaster') &&
      castAnim > 0
    ) {
      const localAim = facingLeft ? Math.atan2(Math.sin(angle), -Math.cos(angle)) : angle;
      const aimArm = localAim - Math.PI / 2 - bodyLean;
      backArmAngle = aimArm;
      backArmThrust = -9 * Math.max(0, castAnim - 0.35);
      frontArmAngle = 0.3 * castWave;
    } else if (attackKind === 'clock_time_stop' && castAnim > 0) {
      backArmAngle = -1.65 * castWave;
      frontArmAngle = 1.65 * castWave;
    } else if (attackKind === 'clock_shurikens' && castAnim > 0) {
      backArmAngle = 0.85 * castWave;
      frontArmAngle = -1.45 * castWave;
      frontArmThrust = 14 * castWave;
    } else if (clockSelfHealActive || (attackKind === 'clock_self_heal' && castAnim > 0)) {
      backArmAngle = 0.52 + Math.sin(time * 8) * 0.06;
      frontArmAngle = -0.52 - Math.sin(time * 8) * 0.06;
    } else if (lobbyClockEmote > 0) {
      backArmAngle = -1.18 * lobbyClockEmote;
      backArmThrust = 6 * lobbyClockEmote;
      frontArmAngle = 0.38 * lobbyClockEmote;
    } else if (!isMoving && !isDashing && attackSwing === 0 && castAnim === 0) {
      backArmAngle = 0.14 + Math.sin(time * 2.0) * 0.04;
      frontArmAngle = -0.14 - Math.sin(time * 2.0) * 0.03;
    }
  }

  return {
    facingLeft,
    stepBounce,
    bodyLean,
    lobbySit,
    lobbyScratch,
    lobbyFlex,
    lobbyType,
    lobbyTvEmote,
    lobbyInjuredEmote,
    lobbySpeakerGroove,
    lobbyClockEmote,
    armWalk,
    swingWave,
    castWave,
    backArmAngle,
    frontArmAngle,
    frontArmThrust,
    backArmThrust,
  };
}

function getTitanSprite(titanBattleMode?: boolean): LoadedSprite | undefined {
  if (titanBattleMode) {
    return getLoadedSprite('titan_battle') ?? getLoadedSprite('titan');
  }
  return getLoadedSprite('titan');
}

function getHeroMetrics(charId: CharacterId, loaded: LoadedSprite, radius: number, time: number, lobbySit: number) {
  const { width: sw, height: sh, bounds } = loaded;
  const targetH = radius * 2.58;
  const scale = targetH / sh;
  const drawW = sw * scale;
  const drawH = targetH;
  const { neckY, waistY, torsoLeftX, torsoRightX, centerX } = bounds;
  const midX = centerX;
  const ox = -midX * scale;
  const oy = -drawH / 2;
  const idleBreathe = Math.sin(time * 3.1) * 1.6;
  const sitDrop = lobbySit * radius * 0.42;
  const armTopY =
    charId === 'titan'
      ? neckY + 4
      : charId === 'injured_titan'
        ? Math.round(sh * 0.305)
        : charId === 'pcman'
          ? Math.min(neckY, Math.round(sh * 0.22))
          : charId === 'tvman'
            ? Math.round(sh * 0.31)
            : charId === 'injured_tvman'
              ? Math.round(sh * 0.325)
              : charId === 'speakerman'
                ? Math.round(sh * 0.325)
                : charId === 'injured_speakerman'
                  ? Math.round(sh * 0.298)
                  : charId === 'clockman'
                    ? Math.round(sh * 0.265)
                    : neckY;
  const armBottomY =
    charId === 'titan'
      ? Math.min(sh, neckY + Math.round(sh * 0.50))
      : charId === 'injured_titan'
        ? Math.round(sh * 0.82)
        : charId === 'pcman' || charId === 'executioner'
          ? Math.min(sh, waistY + 9)
          : charId === 'tvman'
            ? sh
            : charId === 'injured_tvman'
              ? Math.round(sh * 0.855)
              : charId === 'speakerman'
                ? Math.round(sh * 0.825)
                : charId === 'injured_speakerman'
                  ? Math.round(sh * 0.815)
                  : charId === 'clockman'
                    ? Math.round(sh * 0.87)
                    : Math.min(sh, neckY + Math.round(sh * 0.52));
  const armH = Math.max(2, armBottomY - armTopY);
  const shoulderY = oy + (neckY + sh * 0.05) * scale + idleBreathe * 0.4 + sitDrop;
  const coreX =
    charId === 'titan'
      ? ox + ((torsoLeftX + torsoRightX) * 0.5 + 1) * scale
      : charId === 'injured_titan'
        ? ox + sw * 0.575 * scale
        : charId === 'tvman' || charId === 'injured_tvman'
          ? ox + sw * 0.508 * scale
          : charId === 'speakerman'
            ? ox + sw * 0.504 * scale
            : charId === 'injured_speakerman'
              ? ox + sw * 0.461 * scale
              : charId === 'clockman'
                ? ox + sw * 0.535 * scale
                : 0;
  const titanCoreSrcY = neckY + (waistY - neckY) * 0.326;
  const breatheScale = 1 + Math.sin(time * 3.1) * 0.025;
  const coreY =
    charId === 'titan'
      ? oy + waistY * scale + sitDrop + (-(waistY - neckY + 3) * scale + 2 + (titanCoreSrcY - neckY) * scale) * breatheScale
      : charId === 'injured_titan'
        ? oy + sh * 0.367 * scale + sitDrop
        : charId === 'tvman' || charId === 'injured_tvman'
          ? oy + sh * 0.408 * scale + sitDrop
          : charId === 'speakerman'
            ? oy + sh * 0.40 * scale + sitDrop
            : charId === 'injured_speakerman'
              ? oy + sh * 0.435 * scale + sitDrop
              : charId === 'clockman'
                ? oy + sh * 0.43 * scale + sitDrop
                : oy + (neckY + (waistY - neckY) * 0.33) * scale + sitDrop;

  const backBlasterLocalX =
    charId === 'brute'
      ? -torsoLeftX * 0.72 * scale
      : charId === 'injured_titan'
        ? (sw * 0.141 - torsoLeftX) * scale
        : charId === 'speakerman'
          ? (sw * 0.165 - torsoLeftX) * scale
          : charId === 'injured_speakerman'
            ? (sw * 0.088 - torsoLeftX) * scale
            : charId === 'injured_tvman'
              ? (sw * 0.295 - torsoLeftX) * scale
              : charId === 'clockman'
                ? (sw * 0.145 - torsoLeftX) * scale
                : -torsoLeftX * 0.48 * scale;
  const frontBlasterLocalX =
    charId === 'brute'
      ? torsoLeftX * 0.72 * scale
      : charId === 'videotaper'
        ? torsoLeftX * 0.48 * scale
        : charId === 'pcman'
          ? torsoLeftX * 0.55 * scale
          : charId === 'speakerman'
            ? (sw * 0.826 - torsoRightX) * scale
            : charId === 'injured_speakerman'
              ? (sw * 0.824 - torsoRightX) * scale
              : charId === 'clockman'
                ? (sw * 0.85 - torsoRightX) * scale
                : (sw * 0.905 - torsoRightX) * scale;
  const blasterLocalY =
    charId === 'brute'
      ? armH * 0.9 * scale
      : charId === 'injured_titan'
        ? (sh * 0.698 - (neckY + sh * 0.05)) * scale
        : charId === 'videotaper'
          ? armH * 0.88 * scale
          : charId === 'pcman'
            ? armH * 0.82 * scale
            : charId === 'executioner'
              ? (sh * 0.62 - (neckY + sh * 0.05)) * scale
              : charId === 'speakerman' || charId === 'injured_speakerman'
                ? (sh * 0.70 - (neckY + sh * 0.05)) * scale
                : charId === 'injured_tvman'
                  ? (sh * 0.80 - (neckY + sh * 0.05)) * scale
                  : charId === 'clockman'
                    ? (sh * 0.62 - (neckY + sh * 0.05)) * scale
                    : (sh * 0.735 - (neckY + sh * 0.05)) * scale;

  // Titan & Injured Titan shoulder cannons sit right on top of left & right shoulders
  const leftCannonX =
    charId === 'injured_titan'
      ? ox + sw * 0.3 * scale
      : ox + torsoLeftX * 0.44 * scale;
  const rightCannonX =
    charId === 'injured_titan'
      ? ox + sw * 0.842 * scale
      : ox + (torsoRightX + torsoLeftX * 0.65) * scale;
  const cannonY =
    charId === 'injured_titan'
      ? oy + sh * 0.254 * scale + idleBreathe * 0.35 + sitDrop
      : oy + (neckY - sh * 0.07) * scale + idleBreathe * 0.35 + sitDrop;

  return {
    sw,
    sh,
    scale,
    drawW,
    drawH,
    neckY,
    waistY,
    torsoLeftX,
    torsoRightX,
    midX,
    ox,
    oy,
    idleBreathe,
    sitDrop,
    armTopY,
    armH,
    shoulderY,
    coreX,
    coreY,
    backBlasterLocalX,
    frontBlasterLocalX,
    blasterLocalY,
    leftCannonX,
    rightCannonX,
    cannonY,
  };
}

function getMafiaPoseParams(radius: number, opts: SpriteRenderOptions) {
  const angle = opts.angle ?? 0;
  const time = opts.time ?? 0;
  const walkPhase = opts.walkPhase ?? 0;
  const isMoving = opts.isMoving ?? false;
  const attackSwing = opts.attackSwing ?? 0;
  const attackKind = opts.attackKind ?? 'none';
  const castAnim = opts.castAnim ?? 0;
  const spinActive = Boolean(opts.mafiaSpinActive);
  const sprayActive = Boolean(opts.mafiaAcidSprayActive);
  const lasersActive = Boolean(opts.mafiaLasersActive);

  // Matches trimmed dimensions of the uploaded Semi-Titan Mafia sprite (107x113)
  const sw = 107;
  const sh = 113;
  const targetH = radius * 2.58;
  const sc = targetH / sh;
  const s = radius / 46;
  const midX = 53.5;
  const ox = -midX * sc;
  const oy = -targetH * 0.5;

  const facingLeft = spinActive ? Math.cos(time * 24) < 0 : Math.cos(angle) < 0;
  const idleBreathe = Math.sin(time * 3.1) * 1.4 * s;
  const idleBob = Math.sin(time * 2.6) * 1.8 * s;
  const stepBounce = spinActive
    ? 22 * s + Math.sin(time * 14) * 3.5 * s
    : isMoving
      ? Math.abs(Math.sin(walkPhase)) * 5.2 * s
      : -idleBob;

  const punchActive = attackKind === 'mafia_punch' && attackSwing > 0;
  const punchProg = punchActive ? 1 - attackSwing : 0;
  const punchSin = punchActive ? Math.sin(attackSwing * Math.PI) : 0;
  const isFiringOrbs =
    (attackKind === 'mafia_acid_shot' || attackKind === 'mafia_acid_spam') && castAnim > 0;
  const recoil = isFiringOrbs
    ? Math.sin(castAnim * Math.PI) * 7.5 * sc
    : sprayActive
      ? Math.sin(time * 32) * 2.0 * sc
      : 0;

  let bodyLean = isMoving ? 0.08 : 0.015 * Math.sin(time * 1.9);
  if (spinActive) bodyLean = Math.sin(time * 24) * 0.14;
  else if (punchActive) bodyLean = punchProg < 0.25 ? -0.1 * (punchProg / 0.25) : 0.2 * Math.sin(((punchProg - 0.25) / 0.75) * Math.PI);
  else if (sprayActive || lasersActive) bodyLean = 0.06;

  // Local aim angle relative to flipped facing (+X is forward, +Y is down)
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const localAim = Math.atan2(sinA, facingLeft ? -cosA : cosA);
  const clampedAim = Math.max(-0.95, Math.min(0.95, localAim));
  // Resting arms in the sprite hang straight down (+PI/2), so subtracting PI/2 aligns barrels to clampedAim
  const aimArmRot = clampedAim - Math.PI / 2 - bodyLean;

  let leftArmRot = 0.04 + Math.sin(time * 2.2) * 0.03;
  let rightArmRot = -0.04 - Math.sin(time * 2.2) * 0.03;
  let leftThrustX = 0;
  let leftThrustY = 0;
  let rightThrustX = 0;
  let rightThrustY = 0;

  if (spinActive) {
    leftArmRot = 1.28;
    rightArmRot = -1.28;
  } else if (sprayActive || isFiringOrbs) {
    leftArmRot = aimArmRot - 0.03;
    rightArmRot = aimArmRot + 0.03;
    leftThrustX = -Math.cos(clampedAim - bodyLean) * recoil;
    leftThrustY = -Math.sin(clampedAim - bodyLean) * recoil;
    rightThrustX = -Math.cos(clampedAim - bodyLean) * recoil;
    rightThrustY = -Math.sin(clampedAim - bodyLean) * recoil;
  } else if (punchActive) {
    if (punchProg < 0.25) {
      const u = punchProg / 0.25;
      rightArmRot = 0.85 * u;
      leftArmRot = -0.35 * u;
    } else {
      const u = (punchProg - 0.25) / 0.75;
      const thrust = 22 * sc * Math.sin(u * Math.PI);
      rightArmRot = aimArmRot;
      rightThrustX = Math.cos(clampedAim - bodyLean) * thrust;
      rightThrustY = Math.sin(clampedAim - bodyLean) * thrust;
      leftArmRot = 0.45 * (1 - u);
    }
  } else if (isMoving) {
    leftArmRot = Math.sin(walkPhase) * 0.42;
    rightArmRot = -Math.sin(walkPhase) * 0.42;
  }

  // Exact sprite pivot points in local canvas space
  const backShoulder = { x: ox + 35 * sc, y: oy + 36 * sc + idleBreathe * 0.4 };
  const frontShoulder = { x: ox + 71 * sc, y: oy + 36 * sc + idleBreathe * 0.4 };

  const rotOffset = (dx: number, dy: number, rot: number) => {
    const c = Math.cos(rot);
    const sn = Math.sin(rot);
    return { x: dx * c - dy * sn, y: dx * sn + dy * c };
  };

  // Green acid blaster nozzles in sprite: L=(15, 87), R=(91, 87); prong tips at y=96
  const bNozOff = rotOffset((15 - 35) * sc, (87 - 36) * sc, leftArmRot);
  const fNozOff = rotOffset((91 - 71) * sc, (87 - 36) * sc, rightArmRot);
  const bTipOff = rotOffset((15 - 35) * sc, (96 - 36) * sc, leftArmRot);
  const fTipOff = rotOffset((91 - 71) * sc, (96 - 36) * sc, rightArmRot);

  const backNozzleLocal = {
    x: backShoulder.x + leftThrustX + bNozOff.x,
    y: backShoulder.y + leftThrustY + bNozOff.y,
  };
  const frontNozzleLocal = {
    x: frontShoulder.x + rightThrustX + fNozOff.x,
    y: frontShoulder.y + rightThrustY + fNozOff.y,
  };
  const backMuzzleLocal = {
    x: backShoulder.x + leftThrustX + bTipOff.x,
    y: backShoulder.y + leftThrustY + bTipOff.y,
  };
  const frontMuzzleLocal = {
    x: frontShoulder.x + rightThrustX + fTipOff.x,
    y: frontShoulder.y + rightThrustY + fTipOff.y,
  };

  // Upper mechanical shoulder laser claws: pivots at shoulder pads (26, 30) & (80, 30), yellow laser centers at (7, 12) & (99, 12)
  const leftClawPivot = { x: ox + 26 * sc, y: oy + 30 * sc + idleBreathe * 0.45 };
  const rightClawPivot = { x: ox + 80 * sc, y: oy + 30 * sc + idleBreathe * 0.45 };
  const leftClawRot = lasersActive
    ? Math.sin(time * 34) * 0.035 + clampedAim * 0.08
    : Math.sin(time * 2.5) * 0.035;
  const rightClawRot = lasersActive
    ? -Math.sin(time * 34) * 0.035 + clampedAim * 0.08
    : -Math.sin(time * 2.5) * 0.035;

  const lWheelOff = rotOffset((7 - 26) * sc, (12 - 30) * sc, leftClawRot);
  const rWheelOff = rotOffset((99 - 80) * sc, (12 - 30) * sc, rightClawRot);
  const leftClawLocal = { x: leftClawPivot.x + lWheelOff.x, y: leftClawPivot.y + lWheelOff.y };
  const rightClawLocal = { x: rightClawPivot.x + rWheelOff.x, y: rightClawPivot.y + rWheelOff.y };

  const coreLocal = { x: ox + 53.5 * sc, y: oy + 49 * sc + idleBreathe * 0.4 };

  return {
    s,
    sc,
    sw,
    sh,
    ox,
    oy,
    idleBreathe,
    facingLeft,
    stepBounce,
    bodyLean,
    clampedAim,
    punchSin,
    recoil,
    spinActive,
    sprayActive,
    lasersActive,
    isFiringOrbs,
    leftArmRot,
    rightArmRot,
    leftThrustX,
    leftThrustY,
    rightThrustX,
    rightThrustY,
    backShoulder,
    frontShoulder,
    backNozzleLocal,
    frontNozzleLocal,
    backMuzzleLocal,
    frontMuzzleLocal,
    leftClawPivot,
    rightClawPivot,
    leftClawRot,
    rightClawRot,
    leftClawLocal,
    rightClawLocal,
    coreLocal,
  };
}

export function getHeroCoreWorldPos(
  charId: CharacterId,
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { x: number; y: number } {
  if (charId === 'mafia') {
    const mp = getMafiaPoseParams(radius, opts);
    return toWorldPoint(x, y - mp.stepBounce, mp.facingLeft, mp.bodyLean, mp.coreLocal.x, mp.coreLocal.y);
  }
  const pose = computeHeroPose(charId, {
    angle: opts.angle,
    time: opts.time,
    walkPhase: opts.walkPhase ?? 0,
    isMoving: opts.isMoving ?? false,
    attackSwing: opts.attackSwing ?? 0,
    attackKind: opts.attackKind ?? 'none',
    castAnim: opts.castAnim ?? 0,
    isFlaming: opts.isFlaming ?? false,
    isDashing: opts.isDashing ?? false,
    lobbyAnim: opts.lobbyAnim ?? false,
    stompProgress: opts.stompProgress ?? 0,
    soundScreenActive: opts.soundScreenActive ?? false,
    rtxActive: opts.rtxActive ?? false,
    coreLaserActive: opts.coreLaserActive ?? false,
    titanBattleMode: opts.titanBattleMode ?? false,
    titanRushActive: opts.titanRushActive ?? false,
    titanHammerSpin: opts.titanHammerSpin ?? false,
    titanModeSwitchProgress: opts.titanModeSwitchProgress ?? 0,
    tvmanSwordLost: opts.tvmanSwordLost ?? false,
    tvmanHandTeleportHideArm: opts.tvmanHandTeleportHideArm ?? false,
    tvmanScreenMode: opts.tvmanScreenMode ?? 'red',
    tvmanScreenActive: opts.tvmanScreenActive ?? false,
    tvmanCoreLaserActive: opts.tvmanCoreLaserActive ?? false,
    tvmanSpinActive: opts.tvmanSpinActive ?? false,
    tvmanClawAbsorb: opts.tvmanClawAbsorb ?? 0,
    speakerCoreLaserActive: opts.speakerCoreLaserActive ?? false,
    speakerJetpackActive: opts.speakerJetpackActive ?? false,
    speakerSpinActive: opts.speakerSpinActive ?? false,
    speakerSoundBlastProgress: opts.speakerSoundBlastProgress ?? 0,
  });
  const loaded =
    charId === 'titan'
      ? getTitanSprite(opts.titanBattleMode)
      : charId === 'injured_titan'
        ? getLoadedSprite('injured_titan')
        : getLoadedSprite(charId);
  const metrics = loaded ? getHeroMetrics(charId, loaded, radius, opts.time, pose.lobbySit) : null;
  const coreX = metrics ? metrics.coreX : 0;
  const coreY = metrics ? metrics.coreY : getHeroCoreOffsetY(radius);
  return toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, coreX, coreY);
}

export function getHeroHandWorldPositions(
  charId: CharacterId,
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): [{ x: number; y: number }, { x: number; y: number }] {
  if (charId === 'mafia') {
    const mp = getMafiaPoseParams(radius, opts);
    return [
      toWorldPoint(x, y - mp.stepBounce, mp.facingLeft, mp.bodyLean, mp.backMuzzleLocal.x, mp.backMuzzleLocal.y),
      toWorldPoint(x, y - mp.stepBounce, mp.facingLeft, mp.bodyLean, mp.frontMuzzleLocal.x, mp.frontMuzzleLocal.y),
    ];
  }
  const pose = computeHeroPose(charId, {
    angle: opts.angle,
    time: opts.time,
    walkPhase: opts.walkPhase ?? 0,
    isMoving: opts.isMoving ?? false,
    attackSwing: opts.attackSwing ?? 0,
    attackKind: opts.attackKind ?? 'none',
    castAnim: opts.castAnim ?? 0,
    isFlaming: opts.isFlaming ?? false,
    isDashing: opts.isDashing ?? false,
    lobbyAnim: opts.lobbyAnim ?? false,
    stompProgress: opts.stompProgress ?? 0,
    soundScreenActive: opts.soundScreenActive ?? false,
    rtxActive: opts.rtxActive ?? false,
    coreLaserActive: opts.coreLaserActive ?? false,
    titanBattleMode: opts.titanBattleMode ?? false,
    titanRushActive: opts.titanRushActive ?? false,
    titanHammerSpin: opts.titanHammerSpin ?? false,
    titanModeSwitchProgress: opts.titanModeSwitchProgress ?? 0,
    execScytheLaserCharge: opts.execScytheLaserCharge ?? 0,
    execScytheLaserActive: opts.execScytheLaserActive ?? false,
    execAstroSpeedActive: opts.execAstroSpeedActive ?? false,
    execEnergyBlockActive: opts.execEnergyBlockActive ?? false,
    execSoundBlastAnim: opts.execSoundBlastAnim ?? 0,
    tvmanSwordLost: opts.tvmanSwordLost ?? false,
    tvmanHandTeleportHideArm: opts.tvmanHandTeleportHideArm ?? false,
    tvmanScreenMode: opts.tvmanScreenMode ?? 'red',
    tvmanScreenActive: opts.tvmanScreenActive ?? false,
    tvmanCoreLaserActive: opts.tvmanCoreLaserActive ?? false,
    tvmanSpinActive: opts.tvmanSpinActive ?? false,
    tvmanClawAbsorb: opts.tvmanClawAbsorb ?? 0,
    speakerCoreLaserActive: opts.speakerCoreLaserActive ?? false,
    speakerJetpackActive: opts.speakerJetpackActive ?? false,
    speakerSpinActive: opts.speakerSpinActive ?? false,
    speakerSoundBlastProgress: opts.speakerSoundBlastProgress ?? 0,
    injuredAbsorbActive: opts.injuredAbsorbActive ?? false,
  });
  const loaded =
    charId === 'titan'
      ? getTitanSprite(opts.titanBattleMode)
      : charId === 'injured_titan'
        ? getLoadedSprite('injured_titan')
        : getLoadedSprite(charId);
  if (!loaded) {
    const dir = pose.facingLeft ? -1 : 1;
    return [
      { x: x - dir * 16, y: y - radius * 0.1 },
      { x: x + dir * 20, y: y - radius * 0.1 },
    ];
  }
  const m = getHeroMetrics(charId, loaded, radius, opts.time, pose.lobbySit);

  const cosB = Math.cos(pose.backArmAngle);
  const sinB = Math.sin(pose.backArmAngle);
  const bLocalX =
    m.ox + m.torsoLeftX * m.scale + pose.backArmThrust + m.backBlasterLocalX * cosB - m.blasterLocalY * sinB;
  const bLocalY = m.shoulderY + m.backBlasterLocalX * sinB + m.blasterLocalY * cosB;

  const cosF = Math.cos(pose.frontArmAngle);
  const sinF = Math.sin(pose.frontArmAngle);
  const fLocalX =
    m.ox + m.torsoRightX * m.scale + pose.frontArmThrust + m.frontBlasterLocalX * cosF - m.blasterLocalY * sinF;
  const fLocalY = m.shoulderY + m.frontBlasterLocalX * sinF + m.blasterLocalY * cosF;

  return [
    toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, bLocalX, bLocalY),
    toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, fLocalX, fLocalY),
  ];
}

export function getHeroLaserWorldOrigins(
  charId: CharacterId,
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): [{ x: number; y: number }, { x: number; y: number }] {
  if (charId === 'mafia') {
    const mp = getMafiaPoseParams(radius, opts);
    return [
      toWorldPoint(x, y - mp.stepBounce, mp.facingLeft, mp.bodyLean, mp.leftClawLocal.x, mp.leftClawLocal.y),
      toWorldPoint(x, y - mp.stepBounce, mp.facingLeft, mp.bodyLean, mp.rightClawLocal.x, mp.rightClawLocal.y),
    ];
  }
  if (charId !== 'titan' && charId !== 'injured_titan') {
    return getHeroHandWorldPositions(charId, x, y, radius, opts);
  }
  const pose = computeHeroPose(charId, {
    angle: opts.angle,
    time: opts.time,
    walkPhase: opts.walkPhase ?? 0,
    isMoving: opts.isMoving ?? false,
    attackSwing: opts.attackSwing ?? 0,
    attackKind: opts.attackKind ?? 'none',
    castAnim: opts.castAnim ?? 0,
    isFlaming: opts.isFlaming ?? false,
    isDashing: opts.isDashing ?? false,
    lobbyAnim: opts.lobbyAnim ?? false,
    titanBattleMode: opts.titanBattleMode ?? false,
    titanRushActive: opts.titanRushActive ?? false,
    injuredAbsorbActive: opts.injuredAbsorbActive ?? false,
  });
  const loaded = charId === 'titan' ? getTitanSprite(opts.titanBattleMode) : getLoadedSprite('injured_titan');
  if (!loaded) {
    return [
      toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, -radius * 0.56, -radius * 0.65),
      toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, radius * 0.56, -radius * 0.65),
    ];
  }
  const m = getHeroMetrics(charId, loaded, radius, opts.time, pose.lobbySit);
  return [
    toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, m.leftCannonX, m.cannonY),
    toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, m.rightCannonX, m.cannonY),
  ];
}

export function getExecutionerCrossWorldPos(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { x: number; y: number } {
  const chargeRatio = opts.execScytheLaserCharge ?? 0;
  const laserActive = opts.execScytheLaserActive ?? false;
  const pose = computeHeroPose('executioner', {
    angle: opts.angle,
    time: opts.time,
    walkPhase: opts.walkPhase ?? 0,
    isMoving: opts.isMoving ?? false,
    attackSwing: opts.attackSwing ?? 0,
    attackKind: opts.attackKind ?? 'none',
    castAnim: opts.castAnim ?? 0,
    isFlaming: false,
    isDashing: false,
    lobbyAnim: false,
    execScytheLaserCharge: chargeRatio,
    execScytheLaserActive: laserActive,
    execAstroSpeedActive: opts.execAstroSpeedActive ?? false,
    execEnergyBlockActive: opts.execEnergyBlockActive ?? false,
    execSoundBlastAnim: opts.execSoundBlastAnim ?? 0,
  });
  const loaded = getLoadedSprite('executioner');
  if (!loaded) {
    return toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, radius * 0.65, -radius * 0.55);
  }
  const m = getHeroMetrics('executioner', loaded, radius, opts.time, pose.lobbySit);
  const cosB = Math.cos(pose.backArmAngle);
  const sinB = Math.sin(pose.backArmAngle);
  const gripX = m.backBlasterLocalX;
  const gripY = m.blasterLocalY;
  const scaleBoost = 1.08 + chargeRatio * 0.25 + (laserActive ? 0.18 : 0);
  const fullScale = (radius * 2.05 * scaleBoost) / 0.46;
  const headDx = -0.141 * fullScale;
  const headDy = 0.226 * fullScale;
  const handOffsetX = gripX + headDx;
  const handOffsetY = gripY + headDy;
  const bLocalX = m.ox + m.torsoLeftX * m.scale + pose.backArmThrust + handOffsetX * cosB - handOffsetY * sinB;
  const bLocalY = m.shoulderY + handOffsetX * sinB + handOffsetY * cosB;
  return toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, bLocalX, bLocalY);
}

export function getTvmanClawWorldPositions(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): [{ x: number; y: number }, { x: number; y: number }] {
  const pose = computeHeroPose('tvman', {
    angle: opts.angle,
    time: opts.time,
    walkPhase: opts.walkPhase ?? 0,
    isMoving: opts.isMoving ?? false,
    attackSwing: opts.attackSwing ?? 0,
    attackKind: opts.attackKind ?? 'none',
    castAnim: opts.castAnim ?? 0,
    isFlaming: false,
    isDashing: opts.isDashing ?? false,
    lobbyAnim: false,
    tvmanSpinActive: opts.tvmanSpinActive ?? false,
    tvmanScreenActive: opts.tvmanScreenActive ?? false,
    tvmanCoreLaserActive: opts.tvmanCoreLaserActive ?? false,
  });
  const loaded = getLoadedSprite('tvman');
  if (!loaded) {
    return [
      toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, -radius * 0.85, -radius * 0.72),
      toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, radius * 0.85, -radius * 0.72),
    ];
  }
  const m = getHeroMetrics('tvman', loaded, radius, opts.time, pose.lobbySit);
  const clawLx = m.ox + m.sw * 0.16 * m.scale;
  const clawRx = m.ox + m.sw * 0.84 * m.scale;
  const clawY = m.oy + m.sh * 0.16 * m.scale + m.idleBreathe * 0.35;
  return [
    toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, clawLx, clawY),
    toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, clawRx, clawY),
  ];
}

export function getHeroHeadClawWorldPos(
  charId: CharacterId,
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { x: number; y: number } {
  if (charId === 'injured_titan') {
    return getHeroHandWorldPositions('injured_titan', x, y, radius, opts)[0];
  }
  const pose = computeHeroPose(charId, {
    angle: opts.angle,
    time: opts.time,
    walkPhase: opts.walkPhase ?? 0,
    isMoving: opts.isMoving ?? false,
    attackSwing: opts.attackSwing ?? 0,
    attackKind: opts.attackKind ?? 'none',
    castAnim: opts.castAnim ?? 0,
    isFlaming: opts.isFlaming ?? false,
    isDashing: opts.isDashing ?? false,
    lobbyAnim: opts.lobbyAnim ?? false,
    tvmanCoreLaserActive: opts.tvmanCoreLaserActive ?? false,
    tvmanClawAbsorb: opts.tvmanClawAbsorb ?? 0,
    injuredAbsorbActive: opts.injuredAbsorbActive ?? false,
  });
  const loaded = getLoadedSprite(charId);
  if (!loaded) {
    return toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, 0, -radius * 1.12);
  }
  const m = getHeroMetrics(charId, loaded, radius, opts.time, pose.lobbySit);
  const headBobY = m.oy + m.neckY * m.scale + m.idleBreathe * 0.5 + m.sitDrop;
  const headTilt =
    (opts.hitFlash ?? 0) > 0
      ? -0.18
      : (opts.attackSwing ?? 0) > 0
        ? 0.1 * pose.swingWave
        : (opts.isMoving ?? false)
          ? Math.sin((opts.walkPhase ?? 0) * 2) * 0.05
          : Math.sin(opts.time * 2.2) * 0.03;
  const relX = m.ox + m.sw * 0.515 * m.scale;
  const relY = (m.sh * 0.055 - m.neckY) * m.scale;
  const cosH = Math.cos(headTilt);
  const sinH = Math.sin(headTilt);
  const lx = relX * cosH - relY * sinH;
  const ly = headBobY + relX * sinH + relY * cosH;
  return toWorldPoint(x, y - pose.stepBounce, pose.facingLeft, pose.bodyLean, lx, ly);
}

export function drawTvmanTeleportPortalAndArm(
  ctx: CanvasRenderingContext2D,
  opts: {
    sourceX: number;
    sourceY: number;
    portalX: number;
    portalY: number;
    strikeAngle: number;
    progress: number; // 0 -> 1 over animation lifetime
    swordLost: boolean;
    time: number;
  }
) {
  const { sourceX, sourceY, portalX, portalY, strikeAngle, progress, swordLost, time } = opts;
  const openScale =
    progress < 0.22
      ? progress / 0.22
      : progress > 0.78
        ? Math.max(0, (1 - progress) / 0.22)
        : 1;
  const thrust = Math.sin(Math.min(1, Math.max(0, (progress - 0.08) / 0.78)) * Math.PI);

  const drawPortalRing = (px: number, py: number, ang: number, rSize: number) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.scale(Math.max(0.05, openScale) * 0.48, Math.max(0.05, openScale));

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(147, 51, 234, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, rSize * 1.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, rSize, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, rSize * 0.72, time * 12, time * 12 + Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
  };

  // Source portal at TV Man's shoulder
  drawPortalRing(sourceX, sourceY, strikeAngle, 34);

  // Target portal behind enemy + emerging arm/sword stab!
  drawPortalRing(portalX, portalY, strikeAngle, 46);

  const loaded = getLoadedSprite('tvman');
  ctx.save();
  ctx.translate(portalX, portalY);
  ctx.rotate(strikeAngle);

  const reach = thrust * 68;
  const armLen = 58 + reach;

  // Clip emerging arm so it cleanly exits the front half of the portal
  ctx.beginPath();
  ctx.rect(-6, -75, 210, 150);
  ctx.clip();

  if (loaded) {
    const sw = loaded.width;
    const sh = loaded.height;
    const scale = (50 * 2.58) / sh;
    // Left arm in sprite is vertical from y=36..78 (and sword extends to y=114 at x=15..27)
    // Rotate -PI/2 so the downward arm + sword points directly along +X (strikeAngle) toward the enemy's back!
    ctx.save();
    ctx.translate(-16 + reach, 0);
    ctx.rotate(-Math.PI / 2);
    ctx.imageSmoothingEnabled = false;
    const armSrcX = Math.round(sw * 0.218); // x=27..45
    const armSrcW = Math.round(sw * 0.145);
    const armSrcY = Math.round(sh * 0.31); // y=37..80
    const armSrcH = Math.round(sh * 0.362);
    ctx.drawImage(
      loaded.canvas,
      armSrcX,
      armSrcY,
      armSrcW,
      armSrcH,
      -(armSrcW * scale) / 2,
      -8 * scale,
      armSrcW * scale,
      armSrcH * scale
    );
    if (!swordLost) {
      const swordSrcX = Math.round(sw * 0.128); // x=16..27
      const swordSrcW = Math.max(2, armSrcX - swordSrcX);
      const swordSrcY = Math.round(sh * 0.496); // y=59..119
      const swordSrcH = sh - swordSrcY;
      ctx.drawImage(
        loaded.canvas,
        swordSrcX,
        swordSrcY,
        swordSrcW,
        swordSrcH,
        -(swordSrcW * scale) / 2,
        14 * scale,
        swordSrcW * scale,
        swordSrcH * scale
      );
      drawFastGlow(ctx, 0, (14 + swordSrcH * 0.65) * scale, 26, '#c084fc', 0.85 * thrust);
    }
    ctx.restore();
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, -10, armLen * 0.6, 20);
    if (!swordLost) {
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(armLen * 0.55, -5, 58, 10);
    }
  }

  // Impact slash burst at stab tip
  if (thrust > 0.45) {
    drawStarFlare(ctx, swordLost ? reach + 24 : reach + 68, 0, 28 * thrust, swordLost ? '#e879f9' : '#c084fc', 0.9 * thrust);
  }
  ctx.restore();
}

function drawArticulatedHero(
  ctx: CanvasRenderingContext2D,
  charId: CharacterId,
  loaded: LoadedSprite,
  radius: number,
  accent: string,
  opts: {
    angle: number;
    time: number;
    walkPhase: number;
    isMoving: boolean;
    hitFlash: number;
    attackSwing: number;
    attackKind: AttackAnimKind;
    castAnim: number;
    isFlaming: boolean;
    isDashing: boolean;
    alphaOverride: number;
    lobbyAnim: boolean;
    articulatedKnees?: boolean;
    stompProgress?: number;
    soundScreenActive?: boolean;
    rtxActive?: boolean;
    coreLaserActive?: boolean;
    forceSit?: boolean;
    titanBattleMode?: boolean;
    titanRushActive?: boolean;
    titanHammerSpin?: boolean;
    titanHammerThrown?: boolean;
    titanModeSwitchProgress?: number;
    execScytheThrown?: boolean;
    execScytheBroken?: boolean;
    execScytheLaserCharge?: number;
    execScytheLaserActive?: boolean;
    execAstroSpeedActive?: boolean;
    execEnergyBlockActive?: boolean;
    execSoundBlastAnim?: number;
    tvmanSwordLost?: boolean;
    tvmanHandTeleportHideArm?: boolean;
    tvmanScreenMode?: 'red' | 'orange' | 'white';
    tvmanScreenActive?: boolean;
    tvmanCoreLaserActive?: boolean;
    tvmanSpinActive?: boolean;
    tvmanClawAbsorb?: number;
    speakerCoreLaserActive?: boolean;
    speakerJetpackActive?: boolean;
    speakerSpinActive?: boolean;
    speakerSoundBlastProgress?: number;
    speakerKnifeMissing?: boolean;
    injuredAbsorbActive?: boolean;
    injuredHeldOrb?: { color: string; coreColor: string } | null;
    clockTimeStopActive?: boolean;
    clockSelfHealActive?: boolean;
  }
) {
  const {
    angle,
    time,
    walkPhase,
    isMoving,
    hitFlash,
    attackSwing,
    attackKind,
    castAnim,
    isFlaming,
    isDashing,
    alphaOverride,
    lobbyAnim,
    articulatedKnees = false,
    stompProgress = 0,
    soundScreenActive = false,
    rtxActive = false,
    coreLaserActive = false,
    forceSit = false,
    titanBattleMode = false,
    titanRushActive = false,
    titanHammerSpin = false,
    titanHammerThrown = false,
    titanModeSwitchProgress = 0,
    execScytheThrown = false,
    execScytheBroken = false,
    execScytheLaserCharge = 0,
    execScytheLaserActive = false,
    execAstroSpeedActive = false,
    execEnergyBlockActive = false,
    execSoundBlastAnim = 0,
    tvmanSwordLost = false,
    tvmanHandTeleportHideArm = false,
    tvmanScreenMode = 'red',
    tvmanScreenActive = false,
    tvmanCoreLaserActive = false,
    tvmanSpinActive = false,
    tvmanClawAbsorb = 0,
    speakerCoreLaserActive = false,
    speakerJetpackActive = false,
    speakerSpinActive = false,
    speakerSoundBlastProgress = 0,
    speakerKnifeMissing = false,
    injuredAbsorbActive = false,
    injuredHeldOrb = null,
    clockTimeStopActive = false,
    clockSelfHealActive = false,
  } = opts;

  const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
  const pose = computeHeroPose(charId, {
    angle,
    time,
    walkPhase,
    isMoving,
    attackSwing,
    attackKind,
    castAnim,
    isFlaming,
    isDashing,
    lobbyAnim,
    stompProgress,
    soundScreenActive,
    rtxActive,
    coreLaserActive,
    forceSit,
    titanBattleMode,
    titanRushActive,
    titanHammerSpin,
    titanModeSwitchProgress,
    execScytheLaserCharge,
    execScytheLaserActive,
    execAstroSpeedActive,
    execEnergyBlockActive,
    execSoundBlastAnim,
    tvmanSwordLost,
    tvmanHandTeleportHideArm,
    tvmanScreenMode,
    tvmanScreenActive,
    tvmanCoreLaserActive,
    tvmanSpinActive,
    tvmanClawAbsorb,
    speakerCoreLaserActive,
    speakerJetpackActive,
    speakerSpinActive,
    speakerSoundBlastProgress,
    injuredAbsorbActive,
    clockTimeStopActive,
    clockSelfHealActive,
  });
  const m = getHeroMetrics(charId, loaded, radius, time, pose.lobbySit);
  const {
    sw,
    sh,
    scale,
    drawH,
    neckY,
    waistY,
    torsoLeftX,
    torsoRightX,
    midX,
    ox,
    oy,
    idleBreathe,
    sitDrop,
    armTopY,
    armH,
    shoulderY,
    coreX,
    coreY,
    backBlasterLocalX,
    frontBlasterLocalX,
    blasterLocalY,
    leftCannonX,
    rightCannonX,
    cannonY,
  } = m;
  const {
    lobbySit,
    lobbyScratch,
    lobbyFlex,
    lobbyType,
    lobbyTvEmote,
    lobbyInjuredEmote,
    lobbySpeakerGroove,
    lobbyClockEmote,
    swingWave,
    castWave,
    backArmAngle,
    frontArmAngle,
    frontArmThrust,
    backArmThrust,
  } = pose;

  ctx.imageSmoothingEnabled = false;

  // Jetpack thruster flame plumes behind Titan during Rush flight & Speaker Man during Jetpack/Spin/Lobby hover
  if (
    (charId === 'titan' && titanRushActive) ||
    ((charId === 'speakerman' || charId === 'injured_speakerman') && (speakerJetpackActive || speakerSpinActive || lobbySpeakerGroove > 0.15))
  ) {
    const flameFlicker = 0.85 + Math.sin(time * 38) * 0.2;
    const isRedFlame = charId === 'speakerman' || charId === 'injured_speakerman';
    const isLobbyHover = (charId === 'speakerman' || charId === 'injured_speakerman') && !speakerJetpackActive && !speakerSpinActive;
    const flameScale = isLobbyHover ? lobbySpeakerGroove : 1;
    if (isLobbyHover) {
      for (const jx of [-radius * 0.28, radius * 0.28]) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#ef4444';
        ctx.globalAlpha = alphaOverride * 0.56 * flameScale;
        ctx.beginPath();
        ctx.ellipse(jx, shoulderY + radius * 0.62, radius * 0.13, radius * 0.46 * flameFlicker * flameScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fecaca';
        ctx.globalAlpha = alphaOverride * 0.88 * flameScale;
        ctx.beginPath();
        ctx.ellipse(jx, shoulderY + radius * 0.46, radius * 0.065, radius * 0.22 * flameFlicker * flameScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      for (const jy of [shoulderY + radius * 0.05, shoulderY + radius * 0.3]) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = isRedFlame ? '#ef4444' : '#38bdf8';
        ctx.globalAlpha = alphaOverride * 0.58;
        ctx.beginPath();
        ctx.ellipse(-radius * (0.75 + flameFlicker * 0.25), jy, radius * 0.58 * flameFlicker, radius * 0.15, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isRedFlame ? '#fecaca' : '#e0f2fe';
        ctx.globalAlpha = alphaOverride * 0.92;
        ctx.beginPath();
        ctx.ellipse(-radius * 0.56, jy, radius * 0.28 * flameFlicker, radius * 0.075, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Hammer peeking from behind Titan's back during early Battle Mode unsheathe or idle sheathe transition
  const hammerLoaded = charId === 'titan' ? getLoadedSprite('titan_hammer') : undefined;
  if (charId === 'titan' && titanModeSwitchProgress > 0 && titanModeSwitchProgress < 0.45 && titanBattleMode) {
    const peek = titanModeSwitchProgress / 0.45;
    ctx.save();
    ctx.translate(ox + (midX + 6) * scale, shoulderY - radius * (0.2 + peek * 0.35));
    drawTitanHammerAsset(ctx, hammerLoaded, radius * 1.48, -0.65 + peek * 0.35, 0.45, '#38bdf8');
    ctx.restore();
  }

  // Semi-Titan Executioner Rear Astro Coil (spins slowly normally, surges on stride/strike, spins fast on Astro Speed)
  if (charId === 'executioner') {
    const coilLoaded = getLoadedSprite('exec_coil');
    const coilCenterX = ox + midX * scale;
    const coilCenterY = shoulderY - radius * 0.24 + idleBreathe * 0.35;
    const isSlashing = attackKind === 'scythe_slash' && attackSwing > 0;
    const coilSize = radius * (execAstroSpeedActive ? 1.58 : isSlashing ? 1.44 : 1.32);
    const coilRot = execAstroSpeedActive
      ? time * 17
      : time * 1.4 + (isMoving ? Math.sin(walkPhase) * 0.25 : 0) + (isSlashing ? (1 - attackSwing) * 2.4 : 0);
    ctx.save();
    ctx.translate(coilCenterX, coilCenterY);
    if (execAstroSpeedActive || isSlashing) {
      drawFastGlow(ctx, 0, 0, coilSize * 0.85, '#ef4444', alphaOverride * (execAstroSpeedActive ? 0.78 : 0.65 * attackSwing));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ef4444';
      ctx.globalAlpha = alphaOverride * (execAstroSpeedActive ? 0.65 : 0.55 * attackSwing);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, coilSize * 0.62, coilRot, coilRot + Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
    } else {
      const stepPulse = isMoving ? 0.32 + Math.abs(Math.cos(walkPhase)) * 0.22 : 0.28;
      drawFastGlow(ctx, 0, 0, coilSize * 0.58, '#ef4444', alphaOverride * stepPulse);
    }
    ctx.rotate(coilRot);
    if (coilLoaded) {
      const cScale = coilSize / Math.max(coilLoaded.width, coilLoaded.height);
      const cw = coilLoaded.width * cScale;
      const ch = coilLoaded.height * cScale;
      ctx.drawImage(hitFlash > 0 ? coilLoaded.flashCanvas : coilLoaded.canvas, -cw / 2, -ch / 2, cw, ch);
    } else {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, coilSize * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // PC Man Titan RTX 5090 Dual Spinning GPU Cooling Fans behind shoulders
  if (charId === 'pcman' && rtxActive) {
    const fanR = radius * 0.34;
    const fanSpin = time * 26;
    for (const fx of [ox + torsoLeftX * scale - fanR * 0.5, ox + torsoRightX * scale + fanR * 0.5]) {
      const fy = shoulderY - radius * 0.08;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.85)';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, fanR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(fanSpin);
      ctx.fillStyle = '#34d399';
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-2, -fanR * 0.82, 4, fanR * 0.72);
      }
      ctx.restore();
      drawFastGlow(ctx, fx, fy, fanR * 1.4, '#10b981', alphaOverride * 0.45);
    }
  }

  // PC Man Titan Sound Screen Deployed Shoulder Speakers
  if (charId === 'pcman' && soundScreenActive) {
    const bass = Math.abs(Math.sin(time * 16));
    const spkOffset = radius * (0.68 + bass * 0.09);
    for (const dir of [-1, 1] as const) {
      const sx = dir * spkOffset;
      const sy = shoulderY - radius * 0.14;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(dir * 0.16);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.fillRect(-radius * 0.18, -radius * 0.28, radius * 0.36, radius * 0.56);
      ctx.strokeRect(-radius * 0.18, -radius * 0.28, radius * 0.36, radius * 0.56);
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, -radius * 0.1, radius * (0.09 + bass * 0.03), 0, Math.PI * 2);
      ctx.arc(0, radius * 0.11, radius * (0.1 + bass * 0.03), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + bass * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dir * radius * 0.1, 0, radius * (0.34 + bass * 0.18), dir > 0 ? -0.8 : Math.PI - 0.8, dir > 0 ? 0.8 : Math.PI + 0.8);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Upgrade Titan TV Man Rear Purple Shoulder Claws (rendered behind torso/arms; always purple — laser heal goes to Core)
  if (charId === 'tvman') {
    const clawBounce = Math.sin(time * 2.2) * 2.4 - 5.5 * lobbyTvEmote;
    const clawSrcY = 4; // skip top-left JPEG border speck while preserving full claws
    const leftClawW = Math.max(2, Math.max(0, torsoLeftX - 3)); // 0..42 (stops strictly before left ear TV)
    const rightClawX = Math.min(sw - 2, torsoRightX + 3); // 83..124 (starts strictly after right ear TV)
    const clawH = Math.max(2, neckY + 4 - clawSrcY);
    ctx.save();
    ctx.translate(0, sitDrop + clawBounce);
    ctx.drawImage(imgCanvas, 0, clawSrcY, leftClawW, clawH, ox, oy + clawSrcY * scale, leftClawW * scale, clawH * scale);
    ctx.drawImage(
      imgCanvas,
      rightClawX,
      clawSrcY,
      sw - rightClawX,
      clawH,
      ox + rightClawX * scale,
      oy + clawSrcY * scale,
      (sw - rightClawX) * scale,
      clawH * scale
    );
    const clawGlowAlpha = 0.38 + Math.sin(time * 5) * 0.1 + lobbyTvEmote * 0.48;
    drawFastGlow(ctx, ox + sw * 0.16 * scale, oy + sh * 0.16 * scale, radius * (0.28 + lobbyTvEmote * 0.14), '#a855f7', alphaOverride * clawGlowAlpha);
    drawFastGlow(ctx, ox + sw * 0.84 * scale, oy + sh * 0.16 * scale, radius * (0.28 + lobbyTvEmote * 0.14), '#a855f7', alphaOverride * clawGlowAlpha);
    ctx.restore();
  }

  // Injured Upgrade Titan TV Man Rear Purple 3-Prong Shoulder Claws
  if (charId === 'injured_tvman') {
    const clawBounce = Math.sin(time * 2.2) * 2.0 - 4.0 * lobbyInjuredEmote;
    const clawSrcY = 6;
    const leftClawW = Math.max(2, torsoLeftX - 8);
    const rightClawX = Math.min(sw - 2, torsoRightX + 8);
    const clawH = Math.max(2, Math.round(sh * 0.325) - clawSrcY);
    ctx.save();
    ctx.translate(0, sitDrop + clawBounce);
    ctx.drawImage(imgCanvas, 0, clawSrcY, leftClawW, clawH, ox, oy + clawSrcY * scale, leftClawW * scale, clawH * scale);
    ctx.drawImage(
      imgCanvas,
      rightClawX,
      clawSrcY,
      sw - rightClawX,
      clawH,
      ox + rightClawX * scale,
      oy + clawSrcY * scale,
      (sw - rightClawX) * scale,
      clawH * scale
    );
    const clawGlowAlpha = 0.34 + Math.sin(time * 5) * 0.09 + lobbyInjuredEmote * 0.35;
    drawFastGlow(ctx, ox + sw * 0.16 * scale, oy + sh * 0.18 * scale, radius * 0.26, '#a855f7', alphaOverride * clawGlowAlpha);
    drawFastGlow(ctx, ox + sw * 0.84 * scale, oy + sh * 0.18 * scale, radius * 0.26, '#a855f7', alphaOverride * clawGlowAlpha);
    ctx.restore();
  }

  // Upgrade Titan Speaker Man Rear Shoulder Speakers (rendered independently from arms so arms can cross/swing cleanly!)
  if (charId === 'speakerman' || charId === 'injured_speakerman') {
    const blasting = speakerSoundBlastProgress >= 0.19;
    const idleBass = !isMoving ? Math.pow(Math.max(0, Math.sin(time * 5.2)), 4) : 0;
    const grooveBass = lobbySpeakerGroove > 0.2 ? Math.abs(Math.sin(time * 12)) * lobbySpeakerGroove : 0;
    const bass = blasting ? Math.abs(Math.sin(time * 32)) : Math.max(idleBass * 0.45, grooveBass);
    const spkShakeX = blasting ? Math.sin(time * 48) * 2.2 : grooveBass * Math.sin(time * 28) * 1.3;
    const spkShakeY = blasting ? Math.cos(time * 42) * 1.8 : -bass * 2.2;

    ctx.save();
    ctx.translate(spkShakeX, sitDrop + idleBreathe * 0.35 + spkShakeY);
    if (charId === 'injured_speakerman') {
      // Top-left & top-right speakers seamlessly merge with the head sprite; here render the detached far-right angled red speaker intact!
      const rightSpkStart = Math.round(sw * 0.715);
      const rightSpkMidY = Math.round(sh * 0.339);
      const rightSpkTailX = Math.round(sw * 0.775);
      const rightSpkBotY = Math.round(sh * 0.40);
      const bracketX = Math.max(torsoRightX + 1, Math.round(sw * 0.655));
      const bracketTopY = Math.round(sh * 0.25);
      ctx.drawImage(
        imgCanvas,
        rightSpkStart,
        0,
        sw - rightSpkStart,
        rightSpkMidY,
        ox + rightSpkStart * scale,
        oy,
        (sw - rightSpkStart) * scale,
        rightSpkMidY * scale
      );
      if (rightSpkStart > bracketX && rightSpkMidY > bracketTopY) {
        ctx.drawImage(
          imgCanvas,
          bracketX,
          bracketTopY,
          rightSpkStart - bracketX,
          rightSpkMidY - bracketTopY,
          ox + bracketX * scale,
          oy + bracketTopY * scale,
          (rightSpkStart - bracketX) * scale,
          (rightSpkMidY - bracketTopY) * scale
        );
      }
      if (sw > rightSpkTailX && rightSpkBotY > rightSpkMidY) {
        ctx.drawImage(
          imgCanvas,
          rightSpkTailX,
          rightSpkMidY,
          sw - rightSpkTailX,
          rightSpkBotY - rightSpkMidY,
          ox + rightSpkTailX * scale,
          oy + rightSpkMidY * scale,
          (sw - rightSpkTailX) * scale,
          (rightSpkBotY - rightSpkMidY) * scale
        );
      }
      const spkGlow = blasting ? 0.68 + bass * 0.28 : 0.24 + bass * 0.46;
      drawFastGlow(ctx, ox + sw * 0.28 * scale, oy + sh * 0.11 * scale, radius * (blasting ? 0.38 : 0.22 + bass * 0.12), '#ef4444', alphaOverride * spkGlow);
      drawFastGlow(ctx, ox + sw * 0.62 * scale, oy + sh * 0.11 * scale, radius * (blasting ? 0.38 : 0.22 + bass * 0.12), '#ef4444', alphaOverride * spkGlow);
      drawFastGlow(ctx, ox + sw * 0.86 * scale, oy + sh * 0.22 * scale, radius * (blasting ? 0.44 : 0.26 + bass * 0.14), '#ef4444', alphaOverride * spkGlow);
    } else {
      const leftSpkEnd = Math.round(sw * 0.305);
      const rightSpkStart = Math.round(sw * 0.695);
      const spkTopY = Math.round(sh * 0.03);
      const spkBotY = Math.round(sh * 0.34);
      const spkH = Math.max(2, spkBotY - spkTopY);
      ctx.drawImage(imgCanvas, 0, spkTopY, leftSpkEnd, spkH, ox, oy + spkTopY * scale, leftSpkEnd * scale, spkH * scale);
      ctx.drawImage(
        imgCanvas,
        rightSpkStart,
        spkTopY,
        sw - rightSpkStart,
        spkH,
        ox + rightSpkStart * scale,
        oy + spkTopY * scale,
        (sw - rightSpkStart) * scale,
        spkH * scale
      );
      const spkGlow = blasting ? 0.72 + bass * 0.28 : 0.28 + bass * 0.55;
      drawFastGlow(ctx, ox + sw * 0.16 * scale, oy + sh * 0.19 * scale, radius * (blasting ? 0.44 : 0.26 + bass * 0.14), '#ef4444', alphaOverride * spkGlow);
      drawFastGlow(ctx, ox + sw * 0.84 * scale, oy + sh * 0.19 * scale, radius * (blasting ? 0.44 : 0.26 + bass * 0.14), '#ef4444', alphaOverride * spkGlow);
    }

    // Subtle pulsing sonic wave arcs from shoulder speakers during Speaker Man lobby bass groove
    if (lobbySpeakerGroove > 0.25) {
      const waveProg = (time * 2.4) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - waveProg) * 0.75 * lobbySpeakerGroove})`;
      ctx.lineWidth = 2.2;
      const wRad = radius * (0.22 + waveProg * 0.42);
      ctx.beginPath();
      ctx.arc(ox + sw * (charId === 'injured_speakerman' ? 0.22 : 0.12) * scale, oy + sh * 0.14 * scale, wRad, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ox + sw * 0.88 * scale, oy + sh * (charId === 'injured_speakerman' ? 0.21 : 0.15) * scale, wRad, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Titan Clock Man Rear Shoulder Clocks (drawn cleanly above shoulder sleeves!)
  if (charId === 'clockman') {
    const shTopY = 2;
    const shBotY = Math.max(shTopY + 4, armTopY + 1);
    const shH = shBotY - shTopY;
    const leftClkEnd = Math.round(sw * 0.405);
    const rightClkStart = Math.round(sw * 0.64);
    const clkBob = Math.sin(time * 2.8) * 1.4;
    ctx.save();
    ctx.translate(0, sitDrop + idleBreathe * 0.3 + clkBob);
    ctx.drawImage(imgCanvas, 0, shTopY, leftClkEnd, shH, ox, oy + shTopY * scale, leftClkEnd * scale, shH * scale);
    ctx.drawImage(
      imgCanvas,
      rightClkStart,
      shTopY,
      sw - rightClkStart,
      shH,
      ox + rightClkStart * scale,
      oy + shTopY * scale,
      (sw - rightClkStart) * scale,
      shH * scale
    );
    const clkGlow = clockTimeStopActive || clockSelfHealActive ? 0.85 : 0.36 + Math.sin(time * 4.5) * 0.1;
    drawFastGlow(ctx, ox + sw * 0.32 * scale, oy + sh * 0.18 * scale, radius * 0.24, '#fbbf24', alphaOverride * clkGlow);
    drawFastGlow(ctx, ox + sw * 0.72 * scale, oy + sh * 0.18 * scale, radius * 0.24, '#fbbf24', alphaOverride * clkGlow);
    ctx.restore();
  }

  const execStrideAmp = charId === 'executioner' ? (execAstroSpeedActive ? 0.68 : 0.58) : 0.46;
  const execLiftAmp = charId === 'executioner' ? (execAstroSpeedActive ? 12 : 9.5) : 7;
  const legSwing = isDashing || (charId === 'titan' && titanRushActive)
    ? -0.48
    : isMoving
      ? Math.sin(walkPhase) * execStrideAmp
      : 0;
  const legLiftL = titanRushActive ? 3 : isMoving ? Math.max(0, Math.sin(walkPhase)) * execLiftAmp : 0;
  let legLiftR = titanRushActive ? 4 : isMoving ? Math.max(0, -Math.sin(walkPhase)) * execLiftAmp : 0;

  let stompLegAngleOffset = 0;
  if (charId === 'pcman' && stompProgress > 0) {
    if (stompProgress >= 0.24 && stompProgress < 0.375) {
      const liftU = (stompProgress - 0.24) / 0.135;
      legLiftR += liftU * radius * 0.56;
      stompLegAngleOffset = -1.05 * liftU;
    } else if (stompProgress >= 0.375 && stompProgress < 0.62) {
      const slamU = Math.max(0, 1 - (stompProgress - 0.375) / 0.245);
      stompLegAngleOffset = 0.28 * slamU;
    }
  }

  // 1. Back Leg
  const legH = sh - waistY;
  const hipY = oy + waistY * scale + sitDrop;
  const legLSrcX =
    charId === 'titan' || charId === 'injured_titan' || charId === 'injured_speakerman'
      ? torsoLeftX
      : Math.max(0, torsoLeftX - 1);
  const legLSrcW = Math.max(2, midX + 1 - legLSrcX);
  const legLPivotX = (torsoLeftX + midX) * 0.5;
  const backLegAngle =
    lobbySit > 0
      ? -1.22 * lobbySit + Math.sin(time * 7) * 0.08 * lobbySit
      : legSwing;

  if (articulatedKnees) {
    const halfH = Math.round(legH / 2);
    const kneeBend = isMoving ? Math.max(0, Math.sin(walkPhase * 2)) * 0.55 : isDashing || titanRushActive ? 0.35 : 0;
    const upperAngle = lobbySit > 0 ? backLegAngle : backLegAngle * 0.6;
    const lowerAngle =
      lobbySit > 0
        ? 0.08 + Math.sin(time * 7) * 0.08 * lobbySit
        : upperAngle - kneeBend;

    ctx.save();
    ctx.translate(ox + legLPivotX * scale, hipY - legLiftL);
    ctx.rotate(upperAngle);
    ctx.drawImage(imgCanvas, legLSrcX, waistY, legLSrcW, halfH, (legLSrcX - legLPivotX) * scale, -2, legLSrcW * scale, halfH * scale + 2);
    ctx.translate(0, halfH * scale);
    ctx.rotate(lowerAngle - upperAngle);
    ctx.drawImage(imgCanvas, legLSrcX, waistY + halfH, legLSrcW, legH - halfH, (legLSrcX - legLPivotX) * scale, 0, legLSrcW * scale, (legH - halfH) * scale + 2);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(ox + legLPivotX * scale, hipY - legLiftL);
    ctx.rotate(backLegAngle);
    ctx.drawImage(imgCanvas, legLSrcX, waistY, legLSrcW, legH, (legLSrcX - legLPivotX) * scale, -2, legLSrcW * scale, legH * scale + 2);
    ctx.restore();
  }

  // 2. Front Leg
  const legRSrcX = Math.max(0, midX - 1);
  const legRSrcEnd = Math.min(sw, torsoRightX + 1);
  const legRSrcW = Math.max(2, legRSrcEnd - legRSrcX);
  const legRPivotX = (midX + torsoRightX) * 0.5;
  const frontLegAngle =
    lobbySit > 0
      ? -1.05 * lobbySit - Math.sin(time * 7) * 0.08 * lobbySit
      : charId === 'pcman' && stompProgress > 0.24 && stompProgress < 0.62
        ? stompLegAngleOffset
        : isDashing || titanRushActive
          ? -0.35
          : -legSwing;

  if (articulatedKnees) {
    const halfH = Math.round(legH / 2);
    const kneeBend =
      charId === 'pcman' && stompProgress >= 0.24 && stompProgress < 0.375
        ? ((stompProgress - 0.24) / 0.135) * 0.75
        : isMoving
          ? Math.max(0, -Math.sin(walkPhase * 2)) * 0.55
          : isDashing || titanRushActive
            ? 0.35
            : 0;
    const upperAngle = lobbySit > 0 ? frontLegAngle : frontLegAngle * 0.6;
    const lowerAngle =
      lobbySit > 0
        ? 0.12 - Math.sin(time * 7) * 0.08 * lobbySit
        : upperAngle - kneeBend;

    ctx.save();
    ctx.translate(ox + legRPivotX * scale, hipY - legLiftR);
    ctx.rotate(upperAngle);
    ctx.drawImage(imgCanvas, legRSrcX, waistY, legRSrcW, halfH, (legRSrcX - legRPivotX) * scale, -2, legRSrcW * scale, halfH * scale + 2);
    ctx.translate(0, halfH * scale);
    ctx.rotate(lowerAngle - upperAngle);
    ctx.drawImage(imgCanvas, legRSrcX, waistY + halfH, legRSrcW, legH - halfH, (legRSrcX - legRPivotX) * scale, 0, legRSrcW * scale, (legH - halfH) * scale + 2);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(ox + legRPivotX * scale, hipY - legLiftR);
    ctx.rotate(frontLegAngle);
    ctx.drawImage(imgCanvas, legRSrcX, waistY, legRSrcW, legH, (legRSrcX - legRPivotX) * scale, -2, legRSrcW * scale, legH * scale + 2);
    ctx.restore();
  }

  // Ground stomp shock-ring right beneath PC Man's stomping foot
  if (charId === 'pcman' && stompProgress >= 0.375 && stompProgress < 0.58) {
    const impactU = (stompProgress - 0.375) / 0.205;
    ctx.save();
    ctx.strokeStyle = '#c084fc';
    ctx.globalAlpha = alphaOverride * (1 - impactU);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ox + legRPivotX * scale, oy + drawH, radius * (0.5 + impactU * 1.35), radius * (0.18 + impactU * 0.45), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Left arm helper (invoked at the very end of drawHeroRig so the left arm is the topmost layer for all characters)
  const drawTvmanBackArmAndSword = () => {
    const shTvSrcX = Math.round(sw * 0.145); // x=18 (full outer frame of left shoulder TV)
    const armBodyX = Math.round(sw * 0.218); // x=27 (left edge of arm shaft right of hilt)
    const shTvEndY = Math.round(sh * 0.488); // y=58 (bottom edge of shoulder TV)
    const upperH = Math.max(2, shTvEndY - armTopY);
    const armDestY = (armTopY - (neckY + sh * 0.05)) * scale;
    const tvColorHex =
      tvmanScreenMode === 'red' ? '#ef4444' : tvmanScreenMode === 'orange' ? '#f97316' : '#ffffff';

    const drawLeftShoulderTvOverlay = () => {
      const lScrX = (sw * 0.1855 - torsoLeftX) * scale;
      const lScrY = (sh * 0.3361 - (neckY + sh * 0.05)) * scale;
      const lScrW = sw * 0.0403 * scale;
      const lScrH = sh * 0.1345 * scale;
      const tvLit = tvmanScreenActive || attackKind === 'tv_screen_mode' || lobbyTvEmote > 0.25;
      if (tvLit) {
        const litAlpha = tvmanScreenActive ? 0.92 : lobbyTvEmote > 0.25 ? 0.88 * lobbyTvEmote : 0.72 * castAnim;
        ctx.fillStyle = tvColorHex;
        ctx.globalAlpha = alphaOverride * litAlpha;
        ctx.fillRect(lScrX, lScrY, lScrW, lScrH);
        ctx.globalAlpha = alphaOverride;
        drawFastGlow(
          ctx,
          lScrX + lScrW / 2,
          lScrY + lScrH / 2,
          radius * 0.38,
          tvColorHex,
          alphaOverride * (tvmanScreenActive ? 0.85 : Math.max(0.45, 0.72 * lobbyTvEmote))
        );
      } else {
        ctx.fillStyle = tvColorHex;
        ctx.globalAlpha = alphaOverride * 0.32;
        ctx.fillRect(lScrX, lScrY, lScrW, lScrH);
        ctx.globalAlpha = alphaOverride;
      }
    };

    if (tvmanHandTeleportHideArm) {
      // Keep only the shoulder TV pod on the shoulder while the arm+sword teleports through the portal
      const podW = Math.max(2, Math.round(sw * 0.258) - shTvSrcX);
      ctx.save();
      ctx.translate(ox + torsoLeftX * scale, shoulderY);
      ctx.drawImage(
        imgCanvas,
        shTvSrcX,
        armTopY,
        podW,
        upperH,
        (shTvSrcX - torsoLeftX) * scale,
        armDestY,
        podW * scale,
        upperH * scale
      );
      drawLeftShoulderTvOverlay();
      ctx.restore();
      drawFastGlow(ctx, ox + (torsoLeftX - 16) * scale, shoulderY + radius * 0.16, radius * 0.42, '#c084fc', alphaOverride * 0.9);
      return;
    }

    // Unified Left Shoulder TV + Left Arm + Sword rotating together as one rigid limb
    ctx.save();
    ctx.translate(ox + torsoLeftX * scale + backArmThrust, shoulderY);
    ctx.rotate(backArmAngle);

    // 1) Upper Arm + Left Shoulder TV pod (x=18..46, y=37..58) — zero seam, never detaches!
    const upperW = Math.max(2, torsoLeftX + 1 - shTvSrcX);
    ctx.drawImage(
      imgCanvas,
      shTvSrcX,
      armTopY,
      upperW,
      upperH,
      (shTvSrcX - torsoLeftX) * scale,
      armDestY,
      upperW * scale,
      upperH * scale
    );

    // 2) Lower Left Arm below Shoulder TV (x=27..46, y=58..80)
    const lowerEndY = Math.round(sh * 0.672); // y=80
    const lowerH = Math.max(2, lowerEndY - shTvEndY);
    const armBodyW = Math.max(2, torsoLeftX + 1 - armBodyX);
    ctx.drawImage(
      imgCanvas,
      armBodyX,
      shTvEndY,
      armBodyW,
      lowerH,
      (armBodyX - torsoLeftX) * scale,
      (shTvEndY - (neckY + sh * 0.05)) * scale,
      armBodyW * scale,
      lowerH * scale
    );

    drawLeftShoulderTvOverlay();

    // 3) Purple Energy Sword (x=16..27, y=59..119) — cleanly separated from shoulder TV & lower arm
    if (!tvmanSwordLost) {
      const swordSrcX = Math.round(sw * 0.128); // x=16
      const swordSrcW = Math.max(2, armBodyX - swordSrcX);
      const swordSrcY = Math.round(sh * 0.496); // y=59
      const swordSrcH = Math.max(2, sh - swordSrcY);
      ctx.drawImage(
        imgCanvas,
        swordSrcX,
        swordSrcY,
        swordSrcW,
        swordSrcH,
        (swordSrcX - torsoLeftX) * scale,
        (swordSrcY - (neckY + sh * 0.05)) * scale,
        swordSrcW * scale,
        swordSrcH * scale
      );
      const swordGlow =
        tvmanSpinActive || ((attackKind === 'tv_sword_slash' || attackKind === 'tv_sword_slam') && attackSwing > 0)
          ? 0.92
          : lobbyTvEmote > 0.25
            ? 0.35 + lobbyTvEmote * 0.58
            : 0.34 + Math.sin(time * 4.5) * 0.1;
      const tipX = (sw * 0.175 - torsoLeftX) * scale;
      const tipY = (sh * 0.88 - (neckY + sh * 0.05)) * scale;
      drawFastGlow(ctx, tipX, tipY, radius * (swordGlow > 0.5 ? 0.56 : 0.32), '#c084fc', alphaOverride * swordGlow);
      if (swordGlow > 0.5) {
        drawStarFlare(ctx, tipX, tipY, radius * 0.44, '#f3e8ff', alphaOverride * 0.9);
      }
    }
    ctx.restore();
  };

  const drawLeftArm = () => {
    if (charId === 'tvman') {
      drawTvmanBackArmAndSword();
      return;
    }
    const backArmSrcX =
      charId === 'speakerman'
        ? Math.round(sw * 0.11)
        : charId === 'injured_tvman'
          ? Math.round(sw * 0.165)
          : 0;
    const backArmSrcW =
      charId === 'pcman'
        ? torsoLeftX - 3
        : charId === 'titan' || charId === 'injured_titan' || charId === 'injured_speakerman'
          ? torsoLeftX
          : charId === 'speakerman'
            ? Math.max(2, torsoLeftX - backArmSrcX)
            : charId === 'injured_tvman'
              ? Math.max(2, torsoLeftX + 1 - backArmSrcX)
              : charId === 'clockman'
                ? Math.max(2, torsoLeftX + 1)
                : torsoLeftX + 2;
    const backArmH =
      charId === 'pcman'
        ? Math.min(armH, waistY - armTopY + 8)
        : charId === 'titan'
          ? Math.max(2, Math.min(armH, waistY - armTopY))
          : armH;
    const armDestY = -(neckY - armTopY + sh * 0.05) * scale;
    ctx.save();
    ctx.translate(ox + torsoLeftX * scale + backArmThrust, shoulderY);
    ctx.rotate(backArmAngle);
    ctx.drawImage(
      imgCanvas,
      backArmSrcX,
      armTopY,
      backArmSrcW,
      backArmH,
      (backArmSrcX - torsoLeftX) * scale,
      armDestY,
      backArmSrcW * scale,
      backArmH * scale
    );
    if (charId !== 'titan' && charId !== 'pcman' && charId !== 'speakerman' && charId !== 'injured_speakerman' && charId !== 'injured_tvman' && charId !== 'clockman' && attackKind === 'lasers' && castAnim > 0.15) {
      drawStarFlare(ctx, backBlasterLocalX, blasterLocalY, radius * 0.48 * Math.max(0.65, castAnim), accent, alphaOverride);
    }
    if (
      charId === 'clockman' &&
      castAnim > 0.08 &&
      (attackKind === 'clock_yellow_blaster' ||
        attackKind === 'clock_red_blaster' ||
        attackKind === 'clock_green_blaster')
    ) {
      const mColor =
        attackKind === 'clock_red_blaster'
          ? '#ef4444'
          : attackKind === 'clock_green_blaster'
            ? '#22c55e'
            : '#facc15';
      const coreC =
        attackKind === 'clock_red_blaster'
          ? '#fecaca'
          : attackKind === 'clock_green_blaster'
            ? '#bbf7d0'
            : '#fef9c3';
      drawFastGlow(ctx, backBlasterLocalX, blasterLocalY, radius * 0.56, mColor, alphaOverride * Math.max(0.6, castAnim));
      drawStarFlare(ctx, backBlasterLocalX, blasterLocalY, radius * 0.44 * Math.max(0.6, castAnim), coreC, alphaOverride);
    }
    if ((charId === 'speakerman' || charId === 'injured_speakerman') && (speakerSpinActive || ((attackKind === 'speaker_blasters' || attackKind === 'injured_speakerman_blasters') && castAnim > 0.1) || lobbySpeakerGroove > 0.35)) {
      const mAlpha = speakerSpinActive
        ? 0.9
        : lobbySpeakerGroove > 0.35
          ? (0.45 + Math.abs(Math.sin(time * 12)) * 0.45) * lobbySpeakerGroove
          : Math.max(0.55, castAnim);
      drawFastGlow(ctx, backBlasterLocalX, blasterLocalY, radius * 0.48, '#ef4444', alphaOverride * mAlpha);
      drawStarFlare(ctx, backBlasterLocalX, blasterLocalY, radius * 0.38 * mAlpha, '#fecaca', alphaOverride);
    }
    if (
      charId === 'injured_tvman' &&
      ((attackKind === 'orbs' && castAnim > 0.08) ||
        (attackKind === 'punch' && attackSwing > 0.15) ||
        lobbyInjuredEmote > 0.25)
    ) {
      const mAlpha =
        attackKind === 'orbs' && castAnim > 0.08
          ? Math.max(0.55, castAnim)
          : attackKind === 'punch' && attackSwing > 0.15
            ? attackSwing
            : lobbyInjuredEmote;
      drawFastGlow(ctx, backBlasterLocalX, blasterLocalY, radius * 0.54, '#ef4444', alphaOverride * mAlpha);
      drawStarFlare(ctx, backBlasterLocalX, blasterLocalY, radius * 0.44 * mAlpha, '#fecaca', alphaOverride);
    }
    if (charId === 'injured_titan') {
      if (injuredAbsorbActive || tvmanClawAbsorb > 0) {
        const pulse = 0.78 + Math.sin(time * 22) * 0.22;
        const glowCol = tvmanClawAbsorb > 0 ? '#4ade80' : '#22d3ee';
        drawFastGlow(ctx, backBlasterLocalX, blasterLocalY, radius * 0.58 * pulse, glowCol, alphaOverride * 0.95);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = glowCol;
        ctx.globalAlpha = alphaOverride * 0.9;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(backBlasterLocalX, blasterLocalY, radius * (0.28 + 0.08 * Math.sin(time * 18)), time * 8, time * 8 + Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(backBlasterLocalX, blasterLocalY, radius * 0.18, -time * 11, -time * 11 + Math.PI * 1.25);
        ctx.stroke();
        ctx.restore();
      } else if ((attackKind === 'punch' && attackSwing > 0.14) || (attackKind === 'lasers' && castAnim > 0.1)) {
        const mAlpha = attackKind === 'punch' ? attackSwing : Math.max(0.55, castAnim);
        drawFastGlow(ctx, backBlasterLocalX, blasterLocalY, radius * 0.48, '#38bdf8', alphaOverride * mAlpha);
        drawStarFlare(ctx, backBlasterLocalX, blasterLocalY, radius * 0.36 * mAlpha, '#e0f2fe', alphaOverride);
      }
      if (injuredHeldOrb) {
        const orbR = radius * 0.24 * (1 + Math.sin(time * 14) * 0.08);
        drawFastGlow(ctx, backBlasterLocalX, blasterLocalY, orbR * 2.2, injuredHeldOrb.color, alphaOverride * 0.95);
        ctx.save();
        ctx.globalAlpha = alphaOverride;
        ctx.fillStyle = injuredHeldOrb.color;
        ctx.beginPath();
        ctx.arc(backBlasterLocalX, blasterLocalY, orbR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = injuredHeldOrb.coreColor;
        ctx.beginPath();
        ctx.arc(backBlasterLocalX, blasterLocalY, orbR * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  };

  // Titan Shoulder Cannons (cropped outside mini-cameras so cannons stay complete & recoil cleanly!)
  const cannonRecoilY = charId === 'titan' && attackKind === 'shoulder_orbs' && castAnim > 0 ? -castWave * 4.5 : 0;
  const cannonRecoilX = charId === 'titan' && attackKind === 'shoulder_orbs' && castAnim > 0 ? -castWave * 3.5 : 0;
  if (charId === 'titan') {
    const leftCannonSrcW = Math.max(2, torsoLeftX - 4);
    const cannonTopY = 5;
    const cannonSrcH = Math.max(2, neckY + 4 - cannonTopY);
    const rightCannonSrcX = Math.min(sw - 2, torsoRightX + 6);
    const rightCannonSrcW = Math.max(2, sw - rightCannonSrcX);

    // Left shoulder cannon
    ctx.save();
    ctx.translate(cannonRecoilX, idleBreathe * 0.35 + sitDrop + cannonRecoilY);
    ctx.drawImage(
      imgCanvas,
      0,
      cannonTopY,
      leftCannonSrcW,
      cannonSrcH,
      ox,
      oy + cannonTopY * scale,
      leftCannonSrcW * scale,
      cannonSrcH * scale
    );
    ctx.restore();
  }

  // 4. Torso
  const torsoW =
    charId === 'titan' || charId === 'injured_titan' || charId === 'injured_speakerman'
      ? torsoRightX - torsoLeftX + 1
      : torsoRightX - torsoLeftX;
  const torsoH = waistY - neckY + 3;
  const breatheScale = 1 + Math.sin(time * 3.1) * 0.025;
  ctx.save();
  ctx.translate(0, oy + waistY * scale + sitDrop);
  ctx.scale(1, breatheScale);
  ctx.drawImage(
    imgCanvas,
    torsoLeftX,
    neckY,
    torsoW,
    torsoH,
    ox + torsoLeftX * scale,
    -torsoH * scale + 2,
    torsoW * scale,
    torsoH * scale
  );
  // Complete the lower rim of Injured Titan Cameraman's blue shoulder laser pods (rows neckY+1..armTopY)
  if (charId === 'injured_titan' && armTopY > neckY + 1) {
    const podRimY = neckY + 1;
    const podRimH = armTopY - podRimY + 1;
    const destPodY = (-torsoH + (podRimY - neckY)) * scale + 2;
    ctx.drawImage(imgCanvas, 0, podRimY, torsoLeftX, podRimH, ox, destPodY, torsoLeftX * scale, podRimH * scale);
    ctx.drawImage(
      imgCanvas,
      torsoRightX + 1,
      podRimY,
      Math.max(1, sw - (torsoRightX + 1)),
      podRimH,
      ox + (torsoRightX + 1) * scale,
      destPodY,
      Math.max(1, sw - (torsoRightX + 1)) * scale,
      podRimH * scale
    );
  }
  // TV Man Waist/Belt TV Screen glow overlay (x=56..72, y=68..73)
  if (charId === 'tvman') {
    const tvColorHex =
      tvmanScreenMode === 'red' ? '#ef4444' : tvmanScreenMode === 'orange' ? '#f97316' : '#ffffff';
    const wScrX = ox + sw * 0.4516 * scale;
    const wScrY = -torsoH * scale + 2 + (sh * 0.5714 - neckY) * scale;
    const wScrW = sw * 0.129 * scale;
    const wScrH = sh * 0.042 * scale;
    if (tvmanScreenActive || attackKind === 'tv_screen_mode' || lobbyTvEmote > 0.25) {
      ctx.fillStyle = tvColorHex;
      ctx.globalAlpha = alphaOverride * (tvmanScreenActive ? 0.92 : lobbyTvEmote > 0.25 ? 0.88 * lobbyTvEmote : 0.72 * castAnim);
      ctx.fillRect(wScrX, wScrY, wScrW, wScrH);
      ctx.globalAlpha = alphaOverride;
      drawFastGlow(
        ctx,
        wScrX + wScrW / 2,
        wScrY + wScrH / 2,
        radius * 0.36,
        tvColorHex,
        alphaOverride * (tvmanScreenActive ? 0.85 : Math.max(0.45, 0.72 * lobbyTvEmote))
      );
    } else {
      ctx.fillStyle = tvColorHex;
      ctx.globalAlpha = alphaOverride * 0.32;
      ctx.fillRect(wScrX, wScrY, wScrW, wScrH);
      ctx.globalAlpha = alphaOverride;
    }
  }
  ctx.restore();

  // Chest Core Reactor Glow (Normal Mode glowing reactor; armored plate in Battle Mode glows subtler cyan edge)
  const pcmanCoreFiring = charId === 'pcman' && (coreLaserActive || (attackKind === 'lasers' && castAnim > 0.15));
  const tvmanCoreAbsorbing = charId === 'tvman' && tvmanClawAbsorb > 0;
  const speakerCoreFiring = (charId === 'speakerman' || charId === 'injured_speakerman') && speakerCoreLaserActive;
  const titanArmored = charId === 'titan' && titanBattleMode;
  const coreGlow = isFlaming || pcmanCoreFiring || tvmanCoreAbsorbing || speakerCoreFiring || ((charId === 'tvman' || charId === 'injured_tvman') && tvmanCoreLaserActive)
    ? 1.55 + Math.sin(time * 28) * 0.22
    : titanModeSwitchProgress > 0
      ? 1.35 + Math.sin(titanModeSwitchProgress * Math.PI) * 0.5
      : castAnim > 0
        ? 1.2 + castWave * 0.3
        : lobbyFlex > 0
          ? 1.15 + lobbyFlex * 0.45
          : titanArmored
            ? 0.32 + Math.sin(time * 5) * 0.08
            : 0.65 + Math.sin(time * 6) * 0.15;
  const coreColor = tvmanCoreAbsorbing ? '#4ade80' : accent;
  if (charId !== 'executioner') {
    drawFastGlow(
      ctx,
      coreX,
      coreY,
      radius * (titanArmored ? 0.36 : 0.52) * coreGlow,
      coreColor,
      alphaOverride * (isFlaming || pcmanCoreFiring || speakerCoreFiring || tvmanCoreAbsorbing || lobbyFlex > 0.3 ? 0.94 : titanArmored ? 0.42 : 0.7)
    );
  } else if (execSoundBlastAnim > 0 || execScytheLaserActive) {
    const pulse = execScytheLaserActive ? 0.8 + Math.sin(time * 24) * 0.2 : Math.sin(execSoundBlastAnim * Math.PI);
    drawFastGlow(ctx, ox + torsoLeftX * scale, shoulderY, radius * 0.48 * pulse, '#ef4444', alphaOverride * 0.85);
    drawFastGlow(ctx, ox + torsoRightX * scale, shoulderY, radius * 0.48 * pulse, '#ef4444', alphaOverride * 0.85);
  }
  if (pcmanCoreFiring) {
    drawStarFlare(ctx, coreX, coreY, radius * 0.62, '#67e8f9', alphaOverride * 0.95);
  }
  if (speakerCoreFiring) {
    drawStarFlare(ctx, coreX, coreY, radius * 0.66, '#fecaca', alphaOverride * 0.98);
  }
  if (tvmanCoreAbsorbing) {
    drawStarFlare(ctx, coreX, coreY, radius * 0.62, '#bbf7d0', alphaOverride * 0.95);
  } else if ((charId === 'tvman' || charId === 'injured_tvman') && tvmanCoreLaserActive) {
    drawStarFlare(ctx, coreX, coreY, radius * 0.65, '#e9d5ff', alphaOverride * 0.95);
  }

  // 5. Head (plus Titan's side mini-cameras & TV Man's full ear TVs)
  const headBobY = oy + neckY * scale + idleBreathe * 0.5 + sitDrop;
  const headTilt =
    hitFlash > 0
      ? -0.18
      : (charId === 'speakerman' || charId === 'injured_speakerman') && speakerSoundBlastProgress > 0
        ? speakerSoundBlastProgress < 0.19
          ? 0.12
          : -0.22 * Math.sin(Math.min(1, (speakerSoundBlastProgress - 0.19) / 0.81) * Math.PI)
        : charId === 'pcman' && stompProgress > 0 && stompProgress < 0.30
          ? 0.14
          : charId === 'executioner' && attackKind === 'scythe_slash' && attackSwing > 0
            ? ((1 - attackSwing) < 0.28 ? -0.18 * ((1 - attackSwing) / 0.28) : 0.22 * attackSwing)
            : attackSwing > 0
              ? 0.1 * swingWave
              : lobbyScratch > 0
                ? -0.18 * lobbyScratch + Math.sin(time * 18) * 0.04 * lobbyScratch
                : lobbySit > 0
                  ? Math.sin(time * 6) * 0.08 * lobbySit
                  : lobbyTvEmote > 0
                    ? -0.14 * lobbyTvEmote
                    : lobbyInjuredEmote > 0
                      ? -0.11 * lobbyInjuredEmote
                      : lobbySpeakerGroove > 0
                        ? Math.sin(time * 10.4) * 0.095 * lobbySpeakerGroove
                        : isMoving
                          ? Math.sin(walkPhase * 2) * (charId === 'executioner' ? 0.08 : 0.05) - (charId === 'executioner' ? 0.04 : 0)
                          : (charId === 'speakerman' || charId === 'injured_speakerman')
                            ? Math.sin(time * 5.2) * 0.065
                            : charId === 'tvman'
                              ? Math.sin(time * 1.4) * 0.045
                              : Math.sin(time * 2.2) * 0.03;
  const headSrcX =
    charId === 'titan'
      ? Math.max(0, torsoLeftX - 3)
      : charId === 'tvman'
        ? Math.max(0, torsoLeftX - 3)
        : charId === 'injured_tvman'
          ? Math.round(sw * 0.335)
          : charId === 'speakerman'
            ? Math.round(sw * 0.27)
            : charId === 'injured_speakerman'
              ? Math.round(sw * 0.125)
              : charId === 'pcman'
                ? Math.round(sw * 0.18)
                : charId === 'clockman'
                  ? Math.round(sw * 0.39)
                  : 0;
  const headSrcEnd =
    charId === 'titan'
      ? Math.min(sw, torsoRightX + 5)
      : charId === 'tvman'
        ? Math.min(sw, torsoRightX + 3)
        : charId === 'injured_tvman'
          ? Math.round(sw * 0.685)
          : charId === 'speakerman'
            ? Math.round(sw * 0.73)
            : charId === 'injured_speakerman'
              ? Math.round(sw * 0.715)
              : charId === 'pcman'
                ? Math.round(sw * 0.82)
                : charId === 'clockman'
                  ? Math.round(sw * 0.65)
                  : sw;
  const headSrcW = Math.max(2, headSrcEnd - headSrcX);
  const headSrcH =
    charId === 'titan' ||
    charId === 'executioner' ||
    charId === 'tvman' ||
    charId === 'injured_tvman' ||
    charId === 'speakerman' ||
    charId === 'injured_speakerman' ||
    charId === 'clockman'
      ? neckY
      : neckY + 2;
  ctx.save();
  ctx.translate(0, headBobY);
  ctx.rotate(headTilt);

  if (charId === 'injured_speakerman') {
    const splitY = Math.min(headSrcH, Math.round(sh * 0.226));
    const dx0 = ox + headSrcX * scale;
    const dx1 = ox + headSrcEnd * scale;
    const nx0 = ox + torsoLeftX * scale;
    const nx1 = ox + (torsoRightX + 1) * scale;
    const dyTop = -headSrcH * scale;
    const dyMid = (splitY - headSrcH) * scale;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dx0, dyTop);
    ctx.lineTo(dx1, dyTop);
    ctx.lineTo(dx1, dyMid);
    ctx.lineTo(nx1, dyMid);
    ctx.lineTo(nx1, 0);
    ctx.lineTo(nx0, 0);
    ctx.lineTo(nx0, dyMid);
    ctx.lineTo(dx0, dyMid);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(
      imgCanvas,
      headSrcX,
      0,
      headSrcW,
      headSrcH,
      dx0,
      dyTop,
      headSrcW * scale,
      headSrcH * scale
    );
    ctx.restore();
  } else {
    ctx.drawImage(
      imgCanvas,
      headSrcX,
      0,
      headSrcW,
      headSrcH,
      ox + headSrcX * scale,
      -headSrcH * scale,
      headSrcW * scale,
      headSrcH * scale
    );
  }

  // Injured Upgrade Titan TV Man: top Detainer-style purple head claw (absorption vortex & captured orb)
  if (charId === 'injured_tvman') {
    const clawX = ox + sw * 0.515 * scale;
    const clawY = -headSrcH * scale + sh * 0.055 * scale;
    if (injuredAbsorbActive || tvmanClawAbsorb > 0) {
      const pulse = 0.75 + Math.sin(time * 22) * 0.25;
      const glowCol = tvmanClawAbsorb > 0 ? '#4ade80' : '#c084fc';
      drawFastGlow(ctx, clawX, clawY, radius * 0.52 * pulse, glowCol, alphaOverride * 0.92);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = glowCol;
      ctx.globalAlpha = alphaOverride * 0.85;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(clawX, clawY, radius * (0.28 + 0.08 * Math.sin(time * 18)), time * 8, time * 8 + Math.PI * 1.45);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(clawX, clawY, radius * 0.19, -time * 10, -time * 10 + Math.PI * 1.2);
      ctx.stroke();
      ctx.restore();
    } else if (lobbyInjuredEmote > 0.2) {
      drawFastGlow(ctx, clawX, clawY, radius * 0.36, '#a855f7', alphaOverride * 0.65 * lobbyInjuredEmote);
    }

    if (injuredHeldOrb) {
      const orbR = radius * 0.24 * (1 + Math.sin(time * 14) * 0.08);
      drawFastGlow(ctx, clawX, clawY, orbR * 2.1, injuredHeldOrb.color, alphaOverride * 0.9);
      ctx.save();
      ctx.globalAlpha = alphaOverride;
      ctx.fillStyle = injuredHeldOrb.color;
      ctx.beginPath();
      ctx.arc(clawX, clawY, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = injuredHeldOrb.coreColor;
      ctx.beginPath();
      ctx.arc(clawX, clawY, orbR * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Injured Titan Camera Man shoulder laser pod glows when firing lasers or energy orbs
  if (
    charId === 'injured_titan' &&
    castAnim > 0.1 &&
    (attackKind === 'lasers' || attackKind === 'shoulder_orbs')
  ) {
    const podY = -headSrcH * scale + sh * 0.254 * scale;
    const podLx = ox + sw * 0.3 * scale;
    const podRx = ox + sw * 0.842 * scale;
    const podAlpha = Math.max(0.55, castAnim);
    drawFastGlow(ctx, podLx, podY, radius * 0.42, '#38bdf8', alphaOverride * podAlpha);
    drawFastGlow(ctx, podRx, podY, radius * 0.42, '#38bdf8', alphaOverride * podAlpha);
    drawStarFlare(ctx, podLx, podY, radius * 0.28 * podAlpha, '#e0f2fe', alphaOverride);
    drawStarFlare(ctx, podRx, podY, radius * 0.28 * podAlpha, '#e0f2fe', alphaOverride);
  }

  // TV Man Left & Right Ear TV Screens (x=45..49 & x=75..79, y=13..25)
  if (charId === 'tvman') {
    const tvColorHex =
      tvmanScreenMode === 'red' ? '#ef4444' : tvmanScreenMode === 'orange' ? '#f97316' : '#ffffff';
    const earY = -headSrcH * scale + sh * 0.109 * scale;
    const earH = sh * 0.109 * scale;
    const earW = sw * 0.0403 * scale;
    const earL = ox + sw * 0.3629 * scale;
    const earR = ox + sw * 0.6048 * scale;
    if (tvmanScreenActive || attackKind === 'tv_screen_mode' || lobbyTvEmote > 0.25) {
      ctx.fillStyle = tvColorHex;
      ctx.globalAlpha = alphaOverride * (tvmanScreenActive ? 0.94 : lobbyTvEmote > 0.25 ? 0.9 * lobbyTvEmote : 0.75 * castAnim);
      ctx.fillRect(earL, earY, earW, earH);
      ctx.fillRect(earR, earY, earW, earH);
      ctx.globalAlpha = alphaOverride;
      drawFastGlow(ctx, earL + earW / 2, earY + earH / 2, radius * 0.34, tvColorHex, alphaOverride * (tvmanScreenActive ? 0.85 : Math.max(0.45, 0.75 * lobbyTvEmote)));
      drawFastGlow(ctx, earR + earW / 2, earY + earH / 2, radius * 0.34, tvColorHex, alphaOverride * (tvmanScreenActive ? 0.85 : Math.max(0.45, 0.75 * lobbyTvEmote)));
    } else {
      ctx.fillStyle = tvColorHex;
      ctx.globalAlpha = alphaOverride * 0.34;
      ctx.fillRect(earL, earY, earW, earH);
      ctx.fillRect(earR, earY, earW, earH);
      ctx.globalAlpha = alphaOverride;
    }
  }

  // PC Man Titan Monitor Screen Attack Overlays
  if (charId === 'pcman') {
    const scrX = ox + sw * 0.33 * scale;
    const scrY = -headSrcH * scale + sh * 0.095 * scale;
    const scrW = sw * 0.34 * scale;
    const scrH = sh * 0.105 * scale;
    if (soundScreenActive) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.82 + Math.sin(time * 24) * 0.16})`;
      ctx.fillRect(scrX, scrY, scrW, scrH);
      ctx.fillStyle = '#0ea5e9';
      for (let b = 0; b < 5; b++) {
        const bh = scrH * (0.28 + Math.abs(Math.sin(time * 18 + b * 1.1)) * 0.68);
        ctx.fillRect(scrX + b * (scrW / 5) + 1, scrY + scrH - bh, scrW / 5 - 2, bh);
      }
    } else if (pcmanCoreFiring) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.fillRect(scrX, scrY + scrH * 0.35, scrW, scrH * 0.3);
    } else if (stompProgress > 0 && stompProgress < 0.32) {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.65)';
      for (let l = 0; l < 3; l++) {
        const lw = scrW * (0.4 + ((Math.floor(time * 16) + l * 3) % 5) * 0.12);
        ctx.fillRect(scrX + 2, scrY + 2 + l * (scrH / 3), lw, Math.max(1.5, scrH * 0.18));
      }
    } else if (attackKind === 'punch' && attackSwing > 0.1) {
      ctx.fillStyle = '#00f5d4';
      ctx.fillRect(scrX + scrW * 0.12, scrY + scrH * 0.32, scrW * 0.28, scrH * 0.28);
      ctx.fillRect(scrX + scrW * 0.6, scrY + scrH * 0.32, scrW * 0.28, scrH * 0.28);
    } else if (rtxActive) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.62)';
      ctx.fillRect(scrX, scrY + scrH * 0.3, scrW, scrH * 0.38);
    }
  }
  ctx.restore();

  // Holographic Floating Keyboard near PC Man's right shoulder when typing
  if (charId === 'pcman' && ((stompProgress > 0 && stompProgress < 0.32) || lobbyType > 0.15)) {
    const kbAlpha = stompProgress > 0 ? Math.min(1, stompProgress * 6) : lobbyType;
    const kbX = ox + torsoRightX * scale + radius * 0.28;
    const kbY = shoulderY - radius * 0.32;
    ctx.save();
    ctx.translate(kbX, kbY);
    ctx.rotate(-0.22);
    ctx.globalAlpha = alphaOverride * kbAlpha;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = stompProgress > 0 ? '#c084fc' : '#00f5d4';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-radius * 0.34, -radius * 0.12, radius * 0.68, radius * 0.24);
    ctx.strokeRect(-radius * 0.34, -radius * 0.12, radius * 0.68, radius * 0.24);
    const activeKey = Math.floor(time * 24) % 6;
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k === activeKey ? '#ffffff' : stompProgress > 0 ? '#a855f7' : '#2dd4bf';
      ctx.fillRect(-radius * 0.28 + k * radius * 0.095, -radius * 0.05, radius * 0.07, radius * 0.1);
    }
    ctx.restore();
  }

  // Right shoulder cannon (foreground shoulder)
  if (charId === 'titan') {
    const cannonTopY = 5;
    const cannonSrcH = Math.max(2, neckY + 4 - cannonTopY);
    const rightCannonSrcX = Math.min(sw - 2, torsoRightX + 6);
    const rightCannonSrcW = Math.max(2, sw - rightCannonSrcX);

    ctx.save();
    ctx.translate(cannonRecoilX, idleBreathe * 0.35 + sitDrop + cannonRecoilY);
    ctx.drawImage(
      imgCanvas,
      rightCannonSrcX,
      cannonTopY,
      rightCannonSrcW,
      cannonSrcH,
      ox + rightCannonSrcX * scale,
      oy + cannonTopY * scale,
      rightCannonSrcW * scale,
      cannonSrcH * scale
    );
    ctx.restore();
  }

  // 6. Front Arm + Held Hammer / Knife
  const frontArmSrcX =
    charId === 'pcman'
      ? torsoRightX + 2
      : charId === 'titan' ||
          charId === 'injured_titan' ||
          charId === 'speakerman' ||
          charId === 'injured_speakerman' ||
          charId === 'clockman'
        ? torsoRightX + 1
        : charId === 'tvman' || charId === 'injured_tvman'
          ? torsoRightX
          : torsoRightX - 2;
  const frontArmSrcW =
    charId === 'speakerman' || charId === 'injured_tvman'
      ? Math.max(2, Math.round(sw * 0.895) - frontArmSrcX)
      : sw - frontArmSrcX;
  const frontArmH =
    charId === 'pcman'
      ? Math.min(armH, waistY - armTopY + 2)
      : charId === 'injured_titan'
        ? Math.max(2, Math.round(sh * 0.655) - armTopY)
        : charId === 'tvman'
          ? Math.min(armH, Math.round(sh * 0.672) - armTopY)
          : charId === 'injured_tvman'
            ? Math.max(2, Math.round(sh * 0.70) - armTopY)
            : charId === 'clockman'
              ? Math.max(2, Math.round(sh * 0.74) - armTopY)
              : armH;
  const frontArmDestX =
    charId === 'pcman'
      ? 2 * scale
      : charId === 'titan' ||
          charId === 'injured_titan' ||
          charId === 'speakerman' ||
          charId === 'injured_speakerman' ||
          charId === 'clockman'
        ? 1 * scale
        : charId === 'tvman' || charId === 'injured_tvman'
          ? 0
          : -2 * scale;
  const armDestYShared = (armTopY - (neckY + sh * 0.05)) * scale;
  ctx.save();
  ctx.translate(ox + torsoRightX * scale + frontArmThrust, shoulderY);
  ctx.rotate(frontArmAngle);
  if (charId === 'injured_speakerman') {
    // Keep right shoulder sleeve cleanly separate from the angled rear red speaker above/beside it
    const sleeveTopY = Math.round(sh * 0.335);
    const sleeveSplitY = Math.round(sh * 0.403);
    const sleeveEndX = Math.min(sw, Math.round(sw * 0.775));
    const sleeveW = Math.max(2, sleeveEndX - frontArmSrcX);
    const sleeveH = Math.max(1, sleeveSplitY - sleeveTopY);
    ctx.drawImage(
      imgCanvas,
      frontArmSrcX,
      sleeveTopY,
      sleeveW,
      sleeveH,
      frontArmDestX,
      (sleeveTopY - (neckY + sh * 0.05)) * scale,
      sleeveW * scale,
      sleeveH * scale
    );
    const lowerH = Math.max(2, armTopY + frontArmH - sleeveSplitY);
    ctx.drawImage(
      imgCanvas,
      frontArmSrcX,
      sleeveSplitY,
      frontArmSrcW,
      lowerH,
      frontArmDestX,
      (sleeveSplitY - (neckY + sh * 0.05)) * scale,
      frontArmSrcW * scale,
      lowerH * scale
    );
  } else {
    ctx.drawImage(
      imgCanvas,
      frontArmSrcX,
      armTopY,
      frontArmSrcW,
      frontArmH,
      frontArmDestX,
      armDestYShared,
      frontArmSrcW * scale,
      frontArmH * scale
    );
  }
  // TV Man Right Shoulder TV Screen overlay (x=97..101, y=40..55)
  if (charId === 'tvman') {
    const tvColorHex =
      tvmanScreenMode === 'red' ? '#ef4444' : tvmanScreenMode === 'orange' ? '#f97316' : '#ffffff';
    const rScrX = (sw * 0.7823 - torsoRightX) * scale;
    const rScrY = (sh * 0.3361 - (neckY + sh * 0.05)) * scale;
    const rScrW = sw * 0.0403 * scale;
    const rScrH = sh * 0.1345 * scale;
    if (tvmanScreenActive || attackKind === 'tv_screen_mode' || lobbyTvEmote > 0.25) {
      ctx.fillStyle = tvColorHex;
      ctx.globalAlpha = alphaOverride * (tvmanScreenActive ? 0.92 : lobbyTvEmote > 0.25 ? 0.88 * lobbyTvEmote : 0.72 * castAnim);
      ctx.fillRect(rScrX, rScrY, rScrW, rScrH);
      ctx.globalAlpha = alphaOverride;
      drawFastGlow(ctx, rScrX + rScrW / 2, rScrY + rScrH / 2, radius * 0.38, tvColorHex, alphaOverride * (tvmanScreenActive ? 0.85 : Math.max(0.45, 0.72 * lobbyTvEmote)));
    } else {
      ctx.fillStyle = tvColorHex;
      ctx.globalAlpha = alphaOverride * 0.32;
      ctx.fillRect(rScrX, rScrY, rScrW, rScrH);
      ctx.globalAlpha = alphaOverride;
    }
  }

  // Speaker Man Blaster Muzzle Flash & Held / Twirling Knife
  if ((charId === 'speakerman' || charId === 'injured_speakerman') && (speakerSpinActive || ((attackKind === 'speaker_blasters' || attackKind === 'injured_speakerman_blasters') && castAnim > 0.1))) {
    const mAlpha = speakerSpinActive ? 0.9 : Math.max(0.55, castAnim);
    drawFastGlow(ctx, frontBlasterLocalX, blasterLocalY, radius * 0.5, '#ef4444', alphaOverride * mAlpha);
    drawStarFlare(ctx, frontBlasterLocalX, blasterLocalY, radius * 0.42 * mAlpha, '#fecaca', alphaOverride);
  }
  if ((charId === 'speakerman' || charId === 'injured_speakerman') && (attackKind === 'speaker_knife' || attackKind === 'injured_speakerman_knife_stab' || attackKind === 'injured_speakerman_knife_shot') && attackSwing > 0 && !speakerKnifeMissing) {
    const prog = 1 - attackSwing;
    const kRot = prog < 0.25 ? -0.85 : 0.45 + ((prog - 0.25) / 0.75) * 0.55;
    ctx.save();
    ctx.translate(frontBlasterLocalX * 0.88, blasterLocalY * 0.92);
    drawSpeakerKnifeAsset(ctx, radius * 1.15, kRot, 0.92, time);
    ctx.restore();
  } else if ((charId === 'speakerman' || charId === 'injured_speakerman') && lobbySpeakerGroove > 0.28 && !speakerKnifeMissing) {
    ctx.save();
    ctx.translate(frontBlasterLocalX * 0.9, blasterLocalY * 0.96);
    drawSpeakerKnifeAsset(ctx, radius * 1.05, time * 11, 0.78 * lobbySpeakerGroove, time);
    ctx.restore();
  }

  // Titan Arm Cannon Shot muzzle flash right on barrel tip!
  if (charId === 'titan' && attackKind === 'arm_cannon' && castAnim > 0.1) {
    drawFastGlow(ctx, frontBlasterLocalX, blasterLocalY, radius * 0.62 * Math.max(0.5, castAnim), '#38bdf8', alphaOverride);
    drawStarFlare(ctx, frontBlasterLocalX, blasterLocalY, radius * 0.52 * Math.max(0.5, castAnim), '#7dd3fc', alphaOverride);
  }

  // Titan Battle Mode Hammer held in hand (hidden when thrown!)
  const showHeldHammer =
    charId === 'titan' &&
    titanBattleMode &&
    !titanHammerThrown &&
    (titanModeSwitchProgress === 0 || titanModeSwitchProgress >= 0.45);
  if (showHeldHammer) {
    const gripX = frontBlasterLocalX * 0.56;
    const gripY = blasterLocalY * 0.78;
    let hammerRot = 0.24;
    let hammerGlow = 0.15;
    if (titanHammerSpin) {
      hammerRot = 0.95;
      hammerGlow = 0.95;
    } else if (attackKind === 'hammer_swing' && attackSwing > 0) {
      const prog = 1 - attackSwing;
      hammerRot = prog < 0.35 ? -0.35 : 0.15 + ((prog - 0.35) / 0.65) * 0.85;
      hammerGlow = 0.9;
    } else if (titanModeSwitchProgress >= 0.45) {
      const u = (titanModeSwitchProgress - 0.45) / 0.55;
      hammerRot = -0.5 + u * 0.74;
      hammerGlow = 0.75 * (1 - u);
    }
    ctx.save();
    ctx.translate(gripX, gripY);
    drawTitanHammerAsset(ctx, hammerLoaded, radius * 1.56, hammerRot, hammerGlow, '#38bdf8');
    ctx.restore();
  }

  // Hand / Gauntlet Attack Flare
  if (attackSwing > 0.15 && !(charId === 'executioner' && attackKind === 'scythe_slash') && charId !== 'injured_tvman') {
    drawFastGlow(ctx, frontBlasterLocalX, blasterLocalY, radius * (charId === 'pcman' ? 0.56 : 0.48) * attackSwing, accent, alphaOverride * 0.92);
    if ((charId === 'pcman' || charId === 'titan' || charId === 'executioner' || charId === 'tvman' || charId === 'speakerman' || charId === 'injured_speakerman' || charId === 'clockman') && (attackKind === 'punch' || attackKind === 'injured_speakerman_punch' || attackKind === 'hammer_swing' || attackKind === 'speaker_knife' || attackKind === 'injured_speakerman_knife_stab')) {
      drawStarFlare(ctx, frontBlasterLocalX, blasterLocalY, radius * 0.45 * attackSwing, '#ffffff', alphaOverride * 0.85);
    }
  } else if (charId !== 'titan' && charId !== 'pcman' && charId !== 'executioner' && charId !== 'tvman' && charId !== 'injured_tvman' && charId !== 'speakerman' && charId !== 'injured_speakerman' && charId !== 'clockman' && castAnim > 0.15) {
    drawStarFlare(ctx, frontBlasterLocalX, blasterLocalY, radius * 0.5 * Math.max(0.65, castAnim), accent, alphaOverride);
  }
  ctx.restore();

  // 6a. Left Arm rendered as the topmost body layer for all characters
  drawLeftArm();

  // 6b. Executioner Held Scythe (or Transformed Cross during Scythe Laser windup & beam) in his LEFT hand (backArm)
  const showExecScythe =
    charId === 'executioner' &&
    !execScytheBroken &&
    (!execScytheThrown || execScytheLaserCharge > 0 || execScytheLaserActive);
  if (showExecScythe) {
    const isCrossForm = execScytheLaserActive || execScytheLaserCharge >= 0.18;
    let scytheRot = 0;
    let scytheGlow = 0.18;
    if (isCrossForm) {
      scytheRot = execScytheLaserActive ? Math.sin(time * 22) * 0.04 : Math.sin(time * 18) * 0.06;
      scytheGlow = 0.95;
    } else if (execScytheLaserCharge > 0) {
      scytheRot = Math.sin(time * 24) * 0.08;
      scytheGlow = 0.85;
    } else if (attackKind === 'scythe_slash' && attackSwing > 0) {
      const prog = 1 - attackSwing;
      if (prog < 0.28) {
        scytheRot = (prog / 0.28) * 0.35;
      } else {
        const u = (prog - 0.28) / 0.72;
        const snap = 1 - Math.pow(1 - u, 2.2);
        scytheRot = 0.35 - snap * 1.18;
      }
      scytheGlow = 1.0;
    } else if (isMoving) {
      scytheRot = -0.14 + Math.sin(walkPhase) * 0.09;
      scytheGlow = execAstroSpeedActive ? 0.55 : 0.28;
    }
    ctx.save();
    ctx.translate(ox + torsoLeftX * scale + backArmThrust, shoulderY);
    ctx.rotate(backArmAngle);
    ctx.translate(backBlasterLocalX, blasterLocalY);
    if (execEnergyBlockActive && !isCrossForm && execScytheLaserCharge <= 0) {
      // Shift spin center slightly ahead of left hand and render rapid spinning scythe + crimson shield rotor
      ctx.translate(0, radius * 0.28);
      const spinAngle = time * 26;
      const pulse = 0.92 + Math.sin(time * 18) * 0.08;
      const shieldR = radius * 1.16 * pulse;

      // Translucent crimson energy barrier disc
      ctx.save();
      const discGrad = ctx.createRadialGradient(0, 0, shieldR * 0.12, 0, 0, shieldR);
      discGrad.addColorStop(0, 'rgba(254, 202, 202, 0.28)');
      discGrad.addColorStop(0.55, 'rgba(239, 68, 68, 0.22)');
      discGrad.addColorStop(0.88, 'rgba(220, 38, 38, 0.42)');
      discGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR, 0, Math.PI * 2);
      ctx.fill();

      // Blazing additive spinning blade motion-blur trails
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#dc2626';
      ctx.globalAlpha = 0.78 * alphaOverride;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * 0.94, spinAngle, spinAngle + Math.PI * 1.45);
      ctx.stroke();

      ctx.strokeStyle = '#ef4444';
      ctx.globalAlpha = 0.7 * alphaOverride;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * 0.8, spinAngle + Math.PI * 0.7, spinAngle + Math.PI * 1.95);
      ctx.stroke();

      ctx.strokeStyle = '#fecaca';
      ctx.globalAlpha = 0.88 * alphaOverride;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * 0.98, spinAngle + Math.PI, spinAngle + Math.PI * 1.72);
      ctx.stroke();

      // Outer tactical dashed counter-rotating energy ring
      ctx.save();
      ctx.rotate(-time * 8);
      ctx.setLineDash([10, 7]);
      ctx.strokeStyle = '#f87171';
      ctx.globalAlpha = 0.72 * alphaOverride;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * 1.07, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      drawFastGlow(ctx, 0, 0, radius * 1.48, '#ef4444', (0.62 + Math.sin(time * 22) * 0.14) * alphaOverride);
      drawExecutionerScythe(ctx, radius * 2.12, spinAngle, {
        crossForm: false,
        spinAroundCenter: true,
        glowAlpha: 0.95,
        time,
      });
      drawStarFlare(ctx, 0, 0, radius * 0.42 * pulse, '#fecaca', 0.88 * alphaOverride);

      // Orbiting bright crimson energy sparks on the rim
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 4; s++) {
        const a = spinAngle * 1.15 + (s * Math.PI) / 2;
        const sx = Math.cos(a) * shieldR * 0.96;
        const sy = Math.sin(a) * shieldR * 0.96;
        ctx.fillStyle = s % 2 === 0 ? '#fecaca' : '#ef4444';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      drawExecutionerScythe(ctx, radius * 2.05, scytheRot, {
        crossForm: isCrossForm,
        chargeRatio: execScytheLaserCharge,
        laserActive: execScytheLaserActive,
        glowAlpha: scytheGlow,
        time,
      });
      if (attackKind === 'scythe_slash' && attackSwing > 0.12) {
        const prog = 1 - attackSwing;
        drawFastGlow(ctx, -radius * 0.35, radius * 0.45, radius * 0.68 * attackSwing, '#ef4444', alphaOverride * 0.95);
        if (prog < 0.32) {
          drawStarFlare(ctx, -radius * 0.35, radius * 0.45, radius * 0.56 * (prog / 0.32 + 0.3), '#fecaca', alphaOverride * 0.9);
        }
      }
    }
    ctx.restore();

    // Real-time blazing crimson scythe slash crescent sweeping around Executioner during cleave
    if (attackKind === 'scythe_slash' && attackSwing > 0) {
      const prog = 1 - attackSwing;
      if (prog >= 0.26 && prog < 0.92) {
        const u = (prog - 0.26) / 0.66;
        const fade = Math.sin(u * Math.PI);
        const sweepHead = -1.95 + (1 - Math.pow(1 - Math.min(1, u * 1.15), 2)) * 2.75;
        const sweepTail = sweepHead - (1.45 - u * 0.55);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#dc2626';
        ctx.globalAlpha = alphaOverride * fade * 0.52;
        ctx.lineWidth = radius * 0.42 * fade;
        ctx.beginPath();
        ctx.arc(radius * 0.18, shoulderY * 0.45, radius * 1.88, sweepTail, sweepHead);
        ctx.stroke();

        ctx.strokeStyle = '#ef4444';
        ctx.globalAlpha = alphaOverride * fade * 0.88;
        ctx.lineWidth = radius * 0.2 * fade;
        ctx.beginPath();
        ctx.arc(radius * 0.18, shoulderY * 0.45, radius * 1.86, sweepTail + 0.15, sweepHead);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = alphaOverride * fade;
        ctx.lineWidth = radius * 0.08 * fade;
        ctx.beginPath();
        ctx.arc(radius * 0.18, shoulderY * 0.45, radius * 1.84, sweepTail + 0.32, sweepHead);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 7. Upgrade Titan Camera Man Shoulder Cannon Flares (Yellow flares for Battle Mode 'Пушки', cyan idle/mode-switch glow)
  if (charId === 'titan') {
    const yellowShotsActive = attackKind === 'shoulder_orbs' && castAnim > 0.1;
    const cannonColor = yellowShotsActive || titanBattleMode ? '#facc15' : accent;
    const baseGlow = yellowShotsActive ? 1.3 + Math.sin(time * 28) * 0.15 : 0.42 + Math.sin(time * 6) * 0.1;
    drawFastGlow(ctx, leftCannonX + cannonRecoilX, cannonY + cannonRecoilY, radius * 0.24 * baseGlow, cannonColor, alphaOverride * (yellowShotsActive ? 0.95 : 0.42));
    drawFastGlow(ctx, rightCannonX + cannonRecoilX, cannonY + cannonRecoilY, radius * 0.24 * baseGlow, cannonColor, alphaOverride * (yellowShotsActive ? 0.95 : 0.42));
    if (yellowShotsActive) {
      drawStarFlare(ctx, leftCannonX + cannonRecoilX, cannonY + cannonRecoilY, radius * 0.48 * Math.max(0.7, castAnim), '#fde047', alphaOverride);
      drawStarFlare(ctx, rightCannonX + cannonRecoilX, cannonY + cannonRecoilY, radius * 0.48 * Math.max(0.7, castAnim), '#fde047', alphaOverride);
    }
  }
}

function drawMafiaHeroSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
) {
  const {
    time,
    walkPhase = 0,
    isMoving = false,
    hitFlash = 0,
    shieldRatio = 0,
    alphaOverride = 1,
    hideShadow = false,
    articulatedKnees = false,
    scaleMultiplier = 1,
  } = opts;
  const effRadius = radius * scaleMultiplier;
  const mp = getMafiaPoseParams(effRadius, opts);
  const { s, sc, ox, oy, idleBreathe } = mp;
  const loaded = getLoadedSprite('mafia');

  ctx.save();
  ctx.globalAlpha = alphaOverride;

  // Ground shadow
  if (alphaOverride > 0.7 && !hideShadow) {
    const shadowScale = mp.spinActive ? 0.72 : 1 - mp.stepBounce * 0.015;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y + effRadius * 1.12, effRadius * 0.9 * shadowScale, effRadius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Acid spin 360° whirlwind vortex rings (matches Speakerman spin in toxic lime)
  if (mp.spinActive && alphaOverride > 0.6) {
    const spinAng = time * 21;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    for (let ring = 0; ring < 2; ring++) {
      const rRing = effRadius * (1.72 + ring * 0.4);
      const aStart = spinAng + ring * 2.1;
      ctx.strokeStyle = ring === 0 ? '#84cc16' : '#ecfccb';
      ctx.globalAlpha = alphaOverride * (ring === 0 ? 0.72 : 0.9);
      ctx.lineWidth = (ring === 0 ? 11 : 4.5) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -mp.stepBounce * 0.5, rRing, aStart, aStart + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(x, y - mp.stepBounce);
  if (mp.facingLeft) ctx.scale(-1, 1);
  ctx.rotate(mp.bodyLean);

  // Horizontal turntable squash during 360° acid spin
  if (mp.spinActive) {
    const spinScaleX = Math.max(0.32, Math.abs(Math.cos(time * 24)));
    ctx.scale(spinScaleX, 1);
  }

  if (loaded) {
    ctx.imageSmoothingEnabled = false;
    const sw = loaded.width;
    const sh = loaded.height;
    const scaleX = sw / 107;
    const scaleY = sh / 113;

    const blit = (
      src: HTMLCanvasElement,
      rx: number,
      ry: number,
      rw: number,
      rh: number,
      dx: number,
      dy: number,
      dw: number,
      dh: number
    ) => {
      const sx = Math.max(0, Math.min(sw - 1, Math.round(rx * scaleX)));
      const sy = Math.max(0, Math.min(sh - 1, Math.round(ry * scaleY)));
      const cw = Math.max(1, Math.min(sw - sx, Math.round(rw * scaleX)));
      const ch = Math.max(1, Math.min(sh - sy, Math.round(rh * scaleY)));
      ctx.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh);
    };

    const drawLeg = (src: HTMLCanvasElement, isRight: boolean, hipAngle: number, kneeBend: number) => {
      const rx = isRight ? 54 : 36;
      const rw = isRight ? 17 : 18;
      const hipPx = ox + (rx + rw * 0.5) * sc;
      const hipPy = oy + 70 * sc;
      ctx.save();
      ctx.translate(hipPx, hipPy);
      ctx.rotate(hipAngle);
      if (articulatedKnees && Math.abs(kneeBend) > 0.02) {
        const thighH = 21;
        const shinH = 43 - thighH;
        blit(src, rx, 70, rw, thighH + 1, -(rw * 0.5) * sc, 0, rw * sc, (thighH + 1) * sc);
        ctx.translate(0, thighH * sc);
        ctx.rotate(kneeBend);
        blit(src, rx, 70 + thighH, rw, shinH, -(rw * 0.5) * sc, 0, rw * sc, shinH * sc);
      } else {
        blit(src, rx, 70, rw, 43, -(rw * 0.5) * sc, 0, rw * sc, 43 * sc);
      }
      ctx.restore();
    };

    const legSwing = mp.spinActive ? 0.16 : isMoving ? Math.sin(walkPhase) * 0.46 : 0;
    const leftKnee = isMoving ? Math.max(0, -Math.cos(walkPhase)) * 0.48 : 0;
    const rightKnee = isMoving ? Math.max(0, Math.cos(walkPhase)) * 0.48 : 0;
    const breatheScaleY = 1 + Math.sin(time * 3.1) * 0.02;
    const headTilt = mp.spinActive ? 0 : mp.clampedAim * 0.13 + Math.sin(time * 2.1) * 0.02;

    const renderRig = (src: HTMLCanvasElement) => {
      // 1. Back (left) arm + forearm acid cannon (wide lower slice starts at y=46 to include top cannon prongs)
      ctx.save();
      ctx.translate(mp.backShoulder.x + mp.leftThrustX, mp.backShoulder.y + mp.leftThrustY);
      ctx.rotate(mp.leftArmRot);
      blit(src, 18, 31, 18, 15, (18 - 35) * sc, (31 - 36) * sc, 18 * sc, 15 * sc);
      blit(src, 0, 46, 36, 56, (0 - 35) * sc, (46 - 36) * sc, 36 * sc, 56 * sc);
      ctx.restore();

      // 2. Legs (cleanly below waist seam y=70, inside x=36..70 away from dangling acid cannons)
      drawLeg(src, false, -legSwing, leftKnee);
      drawLeg(src, true, legSwing, rightKnee);

      // 3. Torso (x=36..70, y=29..70) with subtle vertical breathing anchored at waist
      ctx.save();
      ctx.translate(ox + 53.5 * sc, oy + 70 * sc);
      ctx.scale(1, breatheScaleY);
      blit(src, 36, 29, 35, 42, (36 - 53.5) * sc, (29 - 70) * sc, 35 * sc, 42 * sc);
      ctx.restore();

      // 4. Head (x=39..67, y=0..26) — single unbroken slice above transparent neck gap y=27..28
      ctx.save();
      ctx.translate(ox + 53.5 * sc, oy + 26 * sc + idleBreathe * 0.55);
      ctx.rotate(headTilt);
      blit(src, 39, 0, 29, 27, (39 - 53.5) * sc, (0 - 26) * sc, 29 * sc, 27 * sc);
      ctx.restore();

      // 5. Front (right) arm + forearm acid cannon
      ctx.save();
      ctx.translate(mp.frontShoulder.x + mp.rightThrustX, mp.frontShoulder.y + mp.rightThrustY);
      ctx.rotate(mp.rightArmRot);
      blit(src, 71, 31, 18, 15, (71 - 71) * sc, (31 - 36) * sc, 18 * sc, 15 * sc);
      blit(src, 71, 46, 36, 56, (71 - 71) * sc, (46 - 36) * sc, 36 * sc, 56 * sc);
      ctx.restore();

      // 6. Upper shoulder mechanical claws + yellow laser wheels (pauldrons cover shoulder pivots)
      ctx.save();
      ctx.translate(mp.leftClawPivot.x, mp.leftClawPivot.y);
      ctx.rotate(mp.leftClawRot);
      blit(src, 0, 0, 36, 31, (0 - 26) * sc, (0 - 30) * sc, 36 * sc, 31 * sc);
      blit(src, 10, 31, 9, 3, (10 - 26) * sc, (31 - 30) * sc, 9 * sc, 3 * sc);
      ctx.restore();

      ctx.save();
      ctx.translate(mp.rightClawPivot.x, mp.rightClawPivot.y);
      ctx.rotate(mp.rightClawRot);
      blit(src, 71, 0, 36, 31, (71 - 80) * sc, (0 - 30) * sc, 36 * sc, 31 * sc);
      blit(src, 88, 31, 9, 3, (88 - 80) * sc, (31 - 30) * sc, 9 * sc, 3 * sc);
      ctx.restore();
    };

    renderRig(loaded.canvas);

    // Hit flash overlay matching exact articulated silhouette
    if (hitFlash > 0.02) {
      ctx.save();
      ctx.globalAlpha = alphaOverride * Math.min(0.85, hitFlash * 0.85);
      renderRig(loaded.flashCanvas);
      ctx.restore();
    }

    // Glowing lime nozzle flares on both forearm acid blasters
    const acidGlow = mp.sprayActive || mp.spinActive || mp.isFiringOrbs ? 0.85 : 0.22;
    drawFastGlow(ctx, mp.backNozzleLocal.x, mp.backNozzleLocal.y, (mp.sprayActive ? 17 : 10) * s, '#84cc16', acidGlow);
    drawFastGlow(ctx, mp.frontNozzleLocal.x, mp.frontNozzleLocal.y, (mp.sprayActive ? 17 : 10) * s, '#a3e635', acidGlow);

    // Glowing yellow flares on both upper shoulder claw laser wheels
    if (mp.lasersActive) {
      const pulse = 0.85 + Math.sin(time * 28) * 0.15;
      drawFastGlow(ctx, mp.leftClawLocal.x, mp.leftClawLocal.y, 20 * s * pulse, '#facc15', 0.92);
      drawFastGlow(ctx, mp.rightClawLocal.x, mp.rightClawLocal.y, 20 * s * pulse, '#facc15', 0.92);
      drawStarFlare(ctx, mp.leftClawLocal.x, mp.leftClawLocal.y, 13 * s * pulse, '#fef9c3', 0.9);
      drawStarFlare(ctx, mp.rightClawLocal.x, mp.rightClawLocal.y, 13 * s * pulse, '#fef9c3', 0.9);
    } else {
      drawFastGlow(ctx, mp.leftClawLocal.x, mp.leftClawLocal.y, 10 * s, '#facc15', 0.22);
      drawFastGlow(ctx, mp.rightClawLocal.x, mp.rightClawLocal.y, 10 * s, '#facc15', 0.22);
    }
  } else {
    // Lightweight fallback while PNG loads
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#b4b4b4';
    ctx.fillRect(-effRadius * 0.42, -effRadius * 0.45, effRadius * 0.84, effRadius * 0.9);
    ctx.beginPath();
    ctx.arc(0, -effRadius * 0.78, effRadius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(-effRadius * 0.78, effRadius * 0.28, effRadius * 0.22, effRadius * 0.12);
    ctx.fillRect(effRadius * 0.56, effRadius * 0.28, effRadius * 0.22, effRadius * 0.12);
  }

  ctx.restore();

  // Energy shield bubble if active
  if (shieldRatio > 0.01 && alphaOverride > 0.7) {
    ctx.save();
    ctx.strokeStyle = `rgba(163, 230, 53, ${0.45 + shieldRatio * 0.4})`;
    ctx.fillStyle = `rgba(132, 204, 22, ${0.08 + shieldRatio * 0.1})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 6 * s, effRadius * 1.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  charId: CharacterId,
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
) {
  if (charId === 'mafia') {
    drawMafiaHeroSprite(ctx, x, y, radius, opts);
    return;
  }
  const {
    angle,
    time,
    walkPhase = 0,
    isMoving = false,
    hitFlash = 0,
    shieldRatio = 0,
    attackSwing = 0,
    attackKind = 'none',
    castAnim = 0,
    isFlaming = false,
    isDashing = false,
    alphaOverride = 1,
    lobbyAnim = false,
    stompProgress = 0,
    soundScreenActive = false,
    rtxActive = false,
    coreLaserActive = false,
    forceSit = false,
    hideShadow = false,
    titanBattleMode = false,
    titanRushActive = false,
    titanHammerSpin = false,
    titanHammerThrown = false,
    titanModeSwitchProgress = 0,
    execScytheThrown = false,
    execScytheBroken = false,
    execScytheLaserCharge = 0,
    execScytheLaserActive = false,
    execAstroSpeedActive = false,
    execEnergyBlockActive = false,
    execSoundBlastAnim = 0,
    tvmanSwordLost = false,
    tvmanHandTeleportHideArm = false,
    tvmanScreenMode = 'red',
    tvmanScreenActive = false,
    tvmanCoreLaserActive = false,
    tvmanSpinActive = false,
    tvmanClawAbsorb = 0,
    speakerCoreLaserActive = false,
    speakerJetpackActive = false,
    speakerSpinActive = false,
    speakerSoundBlastProgress = 0,
    speakerKnifeMissing = false,
    injuredAbsorbActive = false,
    injuredHeldOrb = null,
    clockTimeStopActive = false,
    clockSelfHealActive = false,
  } = opts;

  const pose = computeHeroPose(charId, {
    angle,
    time,
    walkPhase,
    isMoving,
    attackSwing,
    attackKind,
    castAnim,
    isFlaming,
    isDashing,
    lobbyAnim,
    stompProgress,
    soundScreenActive,
    rtxActive,
    coreLaserActive,
    forceSit,
    titanBattleMode,
    titanRushActive,
    titanHammerSpin,
    titanModeSwitchProgress,
    execScytheLaserCharge,
    execScytheLaserActive,
    execAstroSpeedActive,
    execEnergyBlockActive,
    execSoundBlastAnim,
    tvmanSwordLost,
    tvmanHandTeleportHideArm,
    tvmanScreenMode,
    tvmanScreenActive,
    tvmanCoreLaserActive,
    tvmanSpinActive,
    tvmanClawAbsorb,
    speakerCoreLaserActive,
    speakerJetpackActive,
    speakerSpinActive,
    speakerSoundBlastProgress,
    injuredAbsorbActive,
    clockTimeStopActive,
    clockSelfHealActive,
  });
  const facingLeft = pose.facingLeft;
  const stepBounce = pose.stepBounce;
  const bodyLean = pose.bodyLean;
  const accent =
    charId === 'videotaper'
      ? '#14f1d9'
      : charId === 'brute'
        ? '#3b82f6'
        : charId === 'pcman'
          ? '#00f5d4'
          : charId === 'executioner' || charId === 'speakerman' || charId === 'injured_speakerman'
            ? '#ef4444'
            : charId === 'tvman' || charId === 'injured_tvman'
              ? '#a855f7'
              : charId === 'clockman'
                ? '#f59e0b'
                : '#38bdf8';

  ctx.save();
  ctx.globalAlpha = alphaOverride;
  ctx.translate(x, y);

  const scaleMult = opts.scaleMultiplier ?? 1;
  if (scaleMult !== 1) {
    ctx.scale(scaleMult, scaleMult);
  }

  if (alphaOverride > 0.7 && !hideShadow) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    const shadowScale = titanRushActive ? 0.8 : isDashing ? 1.15 : 1 - stepBounce * 0.02;
    ctx.beginPath();
    ctx.ellipse(0, radius * 1.12, radius * 0.9 * shadowScale, radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Executioner crimson reaper ground aura on march, slash, or active Energy Block
    if (charId === 'executioner' && (isMoving || (attackKind === 'scythe_slash' && attackSwing > 0) || execAstroSpeedActive || execEnergyBlockActive)) {
      const pulse = execEnergyBlockActive
        ? 1.05 + Math.sin(time * 16) * 0.08
        : 0.75 + Math.abs(Math.sin(walkPhase)) * 0.35;
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${execEnergyBlockActive ? 0.85 : execAstroSpeedActive ? 0.65 : isMoving ? 0.38 * pulse : 0.55 * attackSwing})`;
      ctx.lineWidth = execEnergyBlockActive ? 3.2 : execAstroSpeedActive ? 2.6 : 2;
      ctx.beginPath();
      ctx.ellipse(0, radius * 1.1, radius * (execEnergyBlockActive ? 1.24 * pulse : 0.98 * pulse), radius * (execEnergyBlockActive ? 0.44 * pulse : 0.34 * pulse), 0, 0, Math.PI * 2);
      ctx.stroke();
      if (execEnergyBlockActive) {
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.42)';
        ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.38 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Upgrade Titan Camera Man: Front-Only Energy Shield Barrier aligned strictly with facing angle!
  if (shieldRatio > 0 && alphaOverride > 0.7) {
    ctx.save();
    const pulse = 0.85 + Math.sin(time * 7) * 0.15;
    if (charId === 'titan') {
      ctx.rotate(angle);
      const rShield = radius * 1.38;
      // Glowing front shield wall
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.72 + shieldRatio * 0.25})`;
      ctx.lineWidth = 4.5;
      ctx.fillStyle = `rgba(56, 189, 248, ${0.14 + shieldRatio * 0.1 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, rShield, -Math.PI * 0.52, Math.PI * 0.52);
      ctx.stroke();
      ctx.lineTo(Math.cos(Math.PI * 0.52) * radius * 0.85, Math.sin(Math.PI * 0.52) * radius * 0.85);
      ctx.arc(0, 0, radius * 0.85, Math.PI * 0.52, -Math.PI * 0.52, true);
      ctx.closePath();
      ctx.fill();

      // Secondary holographic front edge segments
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, rShield * 1.05, -Math.PI * 0.36, Math.PI * 0.36);
      ctx.stroke();
    } else {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.6 + shieldRatio * 0.35})`;
      ctx.lineWidth = 3;
      ctx.fillStyle = `rgba(56, 189, 248, ${0.09 + shieldRatio * 0.08 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Titan Hammer Spin 360° whirlwind vortex rings around player!
  if (charId === 'titan' && titanHammerSpin && alphaOverride > 0.6) {
    const spinAng = time * 17;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let ring = 0; ring < 2; ring++) {
      const rRing = radius * (1.85 + ring * 0.42);
      const aStart = spinAng + ring * 2.1;
      ctx.strokeStyle = ring === 0 ? '#38bdf8' : '#e0f2fe';
      ctx.globalAlpha = alphaOverride * (ring === 0 ? 0.72 : 0.9);
      ctx.lineWidth = ring === 0 ? 12 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -stepBounce * 0.5, rRing, aStart, aStart + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Titan Battle Mode subtle passive armor aura
  if (charId === 'titan' && titanBattleMode && alphaOverride > 0.7) {
    ctx.save();
    ctx.strokeStyle = `rgba(250, 204, 21, ${0.28 + Math.sin(time * 6) * 0.1})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, radius * 1.05, radius * 1.06, radius * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (isDashing || titanRushActive || ((charId === 'speakerman' || charId === 'injured_speakerman') && (speakerJetpackActive || speakerSpinActive)) || (charId === 'pcman' && rtxActive && isMoving) || (charId === 'executioner' && execAstroSpeedActive && isMoving)) {
    ctx.save();
    if (facingLeft) ctx.scale(-1, 1);
    ctx.fillStyle = charId === 'pcman' && rtxActive ? '#10b981' : accent;
    ctx.globalAlpha = alphaOverride * (titanRushActive || speakerJetpackActive || speakerSpinActive ? 0.55 : 0.45);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-radius * (0.7 + i * 0.45), (i - 1) * 10 - (titanRushActive || speakerJetpackActive || speakerSpinActive ? 8 : 0), radius * 0.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (charId === 'executioner' && (execScytheLaserActive || execScytheLaserCharge > 0) && alphaOverride > 0.6) {
    const pulse = 0.85 + Math.sin(time * 18) * 0.15;
    ctx.save();
    ctx.strokeStyle = `rgba(254, 202, 202, ${execScytheLaserActive ? 0.78 * pulse : 0.45 * execScytheLaserCharge})`;
    ctx.lineWidth = execScytheLaserActive ? 3.2 : 2.2;
    ctx.fillStyle = `rgba(239, 68, 68, ${execScytheLaserActive ? 0.12 * pulse : 0.06 * execScytheLaserCharge})`;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.08, radius * 1.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (charId === 'executioner' && execSoundBlastAnim > 0) {
    const wave = Math.sin(execSoundBlastAnim * Math.PI);
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.75 * wave})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.15, radius * (1.2 + (1 - execSoundBlastAnim) * 0.9), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (soundScreenActive) {
    ctx.save();
    const pulse = 0.8 + Math.sin(time * 16) * 0.2;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(0, 245, 212, ${0.5 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (rtxActive) {
    ctx.save();
    const rtxPulse = 0.8 + Math.sin(time * 20) * 0.2;
    ctx.strokeStyle = `rgba(16, 185, 129, ${0.65 * rtxPulse})`;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-radius * 0.65, -radius * 1.15, radius * 1.3, radius * 2.3);
    ctx.restore();
  }

  // TV Man 360° Sword / Fist Spin whirlwind vortex rings & radiating Screen Beam Aura
  if (charId === 'tvman' && tvmanSpinActive && alphaOverride > 0.6) {
    const spinAng = time * 19;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let ring = 0; ring < 2; ring++) {
      const rRing = radius * (1.85 + ring * 0.42);
      const aStart = spinAng + ring * 2.1;
      ctx.strokeStyle = ring === 0 ? '#a855f7' : '#f3e8ff';
      ctx.globalAlpha = alphaOverride * (ring === 0 ? 0.72 : 0.9);
      ctx.lineWidth = ring === 0 ? 12 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -stepBounce * 0.5, rRing, aStart, aStart + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (charId === 'tvman' && tvmanScreenActive && alphaOverride > 0.6) {
    const scrRgb =
      tvmanScreenMode === 'red'
        ? '239, 68, 68'
        : tvmanScreenMode === 'orange'
          ? '249, 115, 22'
          : '248, 250, 252';
    const pulse = 0.82 + Math.sin(time * 16) * 0.18;
    ctx.save();
    ctx.strokeStyle = `rgba(${scrRgb}, ${0.78 * pulse})`;
    ctx.lineWidth = 3.5;
    ctx.fillStyle = `rgba(${scrRgb}, 0.08)`;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = `rgba(${scrRgb}, ${0.48 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Speaker Man Spin 360° crimson barrage vortex rings & Sound Blast radiating sonic rings
  if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSpinActive && alphaOverride > 0.6) {
    const spinAng = time * 21;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let ring = 0; ring < 2; ring++) {
      const rRing = radius * (1.75 + ring * 0.4);
      const aStart = spinAng + ring * 2.1;
      ctx.strokeStyle = ring === 0 ? '#ef4444' : '#fecaca';
      ctx.globalAlpha = alphaOverride * (ring === 0 ? 0.72 : 0.9);
      ctx.lineWidth = ring === 0 ? 11 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -stepBounce * 0.5, rRing, aStart, aStart + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  if ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSoundBlastProgress >= 0.19 && alphaOverride > 0.6) {
    const u = (speakerSoundBlastProgress - 0.19) / 0.81;
    const pulse = 0.75 + Math.abs(Math.sin(time * 22)) * 0.25;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.85 * (1 - u * 0.4) * pulse})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.15, radius * (1.4 + ((time * 2.5) % 1) * 1.8), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(254, 202, 202, ${0.65 * (1 - u * 0.4) * pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.15, radius * (2.2 + ((time * 2.5 + 0.5) % 1) * 1.8), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Titan Clock Man Self-Heal Golden Clockwork Aura
  if (charId === 'clockman' && clockSelfHealActive && alphaOverride > 0.6) {
    const pulse = 0.8 + Math.sin(time * 16) * 0.2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(250, 204, 21, ${0.78 * pulse})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(74, 222, 128, ${0.62 * pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.78, time * 5, time * 5 + Math.PI * 1.45);
    ctx.stroke();
    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2 + time * 1.4;
      const r1 = radius * 1.32;
      const r2 = radius * 1.44;
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(0, -stepBounce);
  if ((charId === 'titan' && titanHammerSpin) || (charId === 'tvman' && tvmanSpinActive) || ((charId === 'speakerman' || charId === 'injured_speakerman') && speakerSpinActive)) {
    // 360-degree continuous horizontal spin illusion while spinning
    const spinFlip = Math.cos(time * ((charId === 'speakerman' || charId === 'injured_speakerman') ? 22 : charId === 'tvman' ? 19 : 17));
    ctx.scale(Math.abs(spinFlip) < 0.22 ? (spinFlip >= 0 ? 0.22 : -0.22) : spinFlip, 1);
  } else if (facingLeft) {
    ctx.scale(-1, 1);
  }
  ctx.rotate(bodyLean);

  const loaded =
    charId === 'titan'
      ? getTitanSprite(titanBattleMode)
      : charId === 'injured_titan'
        ? getLoadedSprite('injured_titan')
        : getLoadedSprite(charId);
  if (loaded) {
    drawArticulatedHero(ctx, charId, loaded, radius, accent, {
      angle,
      time,
      walkPhase,
      isMoving,
      hitFlash,
      attackSwing,
      attackKind,
      castAnim,
      isFlaming,
      isDashing,
      alphaOverride,
      lobbyAnim,
      articulatedKnees: opts.articulatedKnees,
      stompProgress,
      soundScreenActive,
      rtxActive,
      coreLaserActive,
      forceSit,
      titanBattleMode,
      titanRushActive,
      titanHammerSpin,
      titanHammerThrown,
      titanModeSwitchProgress,
      execScytheThrown,
      execScytheBroken,
      execScytheLaserCharge,
      execScytheLaserActive,
      execAstroSpeedActive,
      execEnergyBlockActive,
      execSoundBlastAnim,
      tvmanSwordLost,
      tvmanHandTeleportHideArm,
      tvmanScreenMode,
      tvmanScreenActive,
      tvmanCoreLaserActive,
      tvmanSpinActive,
      tvmanClawAbsorb,
      speakerCoreLaserActive,
      speakerJetpackActive,
      speakerSpinActive,
      speakerSoundBlastProgress,
      speakerKnifeMissing,
      injuredAbsorbActive,
      injuredHeldOrb,
      clockTimeStopActive,
      clockSelfHealActive,
    });
  } else {
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#94a3b8';
    ctx.fillRect(-radius * 0.45, -radius * 0.45, radius * 0.9, radius * 0.9);
    ctx.beginPath();
    ctx.arc(0, -radius * 0.75, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.1, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweeping orbiting hammer head / purple energy blade during 360 spin
  if (charId === 'titan' && titanHammerSpin) {
    const hammerLoaded = getLoadedSprite('titan_hammer');
    ctx.save();
    ctx.translate(radius * 0.65, -radius * 0.08);
    drawTitanHammerAsset(ctx, hammerLoaded, radius * 1.65, Math.PI * 0.42, 0.95, '#7dd3fc');
    ctx.restore();
  } else if (charId === 'tvman' && tvmanSpinActive && !tvmanSwordLost) {
    ctx.save();
    ctx.translate(radius * 0.72, -radius * 0.02);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(-4, -radius * 0.1, radius * 1.25, radius * 0.2);
    ctx.fillStyle = '#f3e8ff';
    ctx.fillRect(0, -radius * 0.04, radius * 1.15, radius * 0.08);
    drawStarFlare(ctx, radius * 1.22, 0, radius * 0.38, '#e879f9', alphaOverride * 0.95);
    ctx.restore();
  }

  ctx.restore();
}

export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  enemyId: EnemyId,
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
) {
  const {
    angle,
    time,
    walkPhase = 0,
    isMoving = false,
    hitFlash = 0,
    teleportAlpha = 1,
    acidTelegraph = 0,
    chargeTelegraph = 0,
    attackSwing = 0,
    castAnim = 0,
    isDashing = false,
    alphaOverride = 1,
    detainerHeldOrbs = [],
    detainerLaserActive = false,
    lobbyAnim = false,
  } = opts;

  const facingLeft = Math.cos(angle) < 0;
  const astroFall = opts.astroFallProgress ?? 0;
  const juggSpinActive = !!opts.juggSpinActive;
  const juggRamWindup = opts.juggRamWindup ?? 0;
  const juggMegaDashActive = !!opts.juggMegaDashActive;
  const juggStunned = !!opts.juggStunned;
  const hover =
    enemyId === 'gman4'
      ? Math.sin(time * 4.2) * (isMoving ? 5.5 : 3)
      : enemyId === 'astroufo'
        ? (isMoving ? Math.abs(Math.sin(walkPhase)) * 4.5 : Math.sin(time * 3.1) * 2.5) * (1 - astroFall)
        : isMoving
          ? Math.abs(Math.sin(walkPhase)) * 5
          : Math.sin(time * 2.8) * 1.5;

  ctx.save();
  ctx.globalAlpha = Math.max(0.15, teleportAlpha) * alphaOverride;
  ctx.translate(x, y);

  if (acidTelegraph > 0 && alphaOverride > 0.7) {
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = `rgba(163, 230, 53, ${0.16 + acidTelegraph * 0.3})`;
    ctx.strokeStyle = `rgba(190, 242, 100, ${0.55 + acidTelegraph * 0.45})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 205, -0.58, 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (chargeTelegraph > 0 && alphaOverride > 0.7) {
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle =
      enemyId === 'astroufo'
        ? `rgba(239, 68, 68, ${0.45 + chargeTelegraph * 0.55})`
        : `rgba(251, 191, 36, ${0.4 + chargeTelegraph * 0.6})`;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(radius + 320, 0);
    ctx.stroke();
    ctx.restore();
  }

  if (alphaOverride > 0.7) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.6)';
    ctx.beginPath();
    ctx.ellipse(0, radius * 1.05, radius * (1.0 + astroFall * 0.25), radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Astro Juggernaut 360 spin crimson vortex rings
  if (enemyId === 'astrojuggernaut' && juggSpinActive && alphaOverride > 0.6) {
    const spinAng = time * 19;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let ring = 0; ring < 2; ring++) {
      const rRing = radius * (1.82 + ring * 0.42);
      const aStart = spinAng + ring * 2.1;
      ctx.strokeStyle = ring === 0 ? '#ef4444' : '#fecaca';
      ctx.globalAlpha = alphaOverride * (ring === 0 ? 0.74 : 0.9);
      ctx.lineWidth = ring === 0 ? 12 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -hover * 0.5, rRing, aStart, aStart + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(0, -hover + astroFall * radius * 0.55);
  if (enemyId === 'astrojuggernaut' && juggSpinActive) {
    const spinFlip = Math.cos(time * 20);
    ctx.scale(Math.abs(spinFlip) < 0.22 ? (spinFlip >= 0 ? 0.22 : -0.22) : spinFlip, 1);
  } else if (facingLeft) {
    ctx.scale(-1, 1);
  }

  let tilt = Math.sin(time * 2.5) * 0.025;
  if (astroFall > 0) tilt = astroFall * 1.38;
  else if (juggStunned || opts.doomStunned) tilt = Math.sin(time * 6.5) * 0.09 + 0.07;
  else if (juggMegaDashActive) tilt = 0.32;
  else if (chargeTelegraph > 0) tilt = -0.18 * chargeTelegraph;
  else if (juggRamWindup > 0) tilt = -0.2 * juggRamWindup;
  else if (juggSpinActive) tilt = 0.14;
  else if (isDashing) tilt = 0.24;
  else if (attackSwing > 0) tilt = Math.sin(attackSwing * Math.PI) * 0.24;
  else if (hitFlash > 0) tilt = -0.15;
  else if (isMoving && enemyId !== 'gman4') tilt = enemyId === 'detainer' ? 0.14 : 0.05;
  ctx.rotate(tilt);

  const useOldGt4 = !!opts.oldGt4Model;
  const loaded =
    enemyId === 'gman4' && useOldGt4
      ? (getLoadedSprite('gman4_old') || getLoadedSprite('gman4'))
      : enemyId === 'astroufo' && opts.astroBroken
        ? (getLoadedSprite('astroufo_broken') || getLoadedSprite('astroufo'))
        : getLoadedSprite(enemyId);

  if (enemyId === 'gman4') {
    const laserWindup = opts.laserWindup ?? 0;
    const gAnim = computeGman4Anim(time, {
      isMoving,
      hitFlash,
      castAnim,
      laserWindup,
      chargeTelegraph,
      isDashing,
      lobbyAnim,
    });

    ctx.translate(gAnim.flyShakeX, gAnim.flyOffsetY);

    if (loaded) {
      const sw = loaded.width;
      const sh = loaded.height;
      const drawH = radius * 2.25;
      const drawW = drawH * (sw / sh);
      const scale = drawH / sh;
      const ox = -drawW / 2;
      const oy = -drawH / 2;
      const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
      ctx.imageSmoothingEnabled = false;

      if (useOldGt4) {
        // Classic G-T 4.0 with breathing squash/stretch, thruster flames, recoil & headbutt cone
        const flameLen = (isDashing ? 32 : 14) + gAnim.extraFlame + Math.sin(time * 28) * 5;
        for (const tx of [-radius * 0.45, radius * 0.18]) {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(tx - 9, radius * 0.7);
          ctx.lineTo(tx + 9, radius * 0.7);
          ctx.lineTo(tx, radius * 0.7 + flameLen);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(tx - 4.5, radius * 0.7);
          ctx.lineTo(tx + 4.5, radius * 0.7);
          ctx.lineTo(tx, radius * 0.7 + flameLen * 0.62);
          ctx.closePath();
          ctx.fill();
        }

        ctx.save();
        ctx.translate(gAnim.recoilX, 0);
        ctx.scale(1 + gAnim.chestBreathe * 0.4, 1 - gAnim.chestBreathe * 0.3);
        ctx.drawImage(imgCanvas, ox, oy, drawW, drawH);
        ctx.restore();
      } else {
        // Articulated G-T 4.0 Remodel (Head + Shades, Central Torso + Core, Left/Right Cannon Pods, Lower Chassis)
        const neckCutY = Math.round(sh * 0.28);
        const waistCutY = Math.round(sh * 0.652);
        const wingBottomY = Math.round(sh * 0.746);
        const leftWingCutX = Math.round(sw * 0.284);
        const rightWingCutX = Math.round(sw * 0.704);
        const torsoSrcW = rightWingCutX - leftWingCutX;

        const flameLen = (isDashing ? 32 : 13) + gAnim.extraFlame + Math.sin(time * 30) * 4.5;

        // Central bottom booster flame under lower chassis
        const coreJetLen = flameLen * 0.72;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(-9, oy + drawH - 2);
        ctx.lineTo(9, oy + drawH - 2);
        ctx.lineTo(0, oy + drawH + coreJetLen);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-4, oy + drawH - 2);
        ctx.lineTo(4, oy + drawH - 2);
        ctx.lineTo(0, oy + drawH + coreJetLen * 0.6);
        ctx.closePath();
        ctx.fill();

        // 1. Lower Chassis (waistCutY .. sh, central column + lower skirt/stabilizers)
        const lowerScaleY = 1 - 0.09 * chargeTelegraph + Math.sin(time * 4.2) * 0.025;
        ctx.save();
        ctx.translate(0, oy + waistCutY * scale);
        ctx.scale(1, lowerScaleY);
        ctx.drawImage(
          imgCanvas,
          leftWingCutX,
          waistCutY,
          torsoSrcW,
          wingBottomY - waistCutY,
          ox + leftWingCutX * scale,
          0,
          torsoSrcW * scale,
          (wingBottomY - waistCutY) * scale + 1
        );
        ctx.drawImage(
          imgCanvas,
          0,
          wingBottomY,
          sw,
          sh - wingBottomY,
          ox,
          (wingBottomY - waistCutY) * scale,
          drawW,
          (sh - wingBottomY) * scale
        );
        ctx.restore();

        // 2. Central Torso & Reactor Chest
        const torsoH = waistCutY - neckCutY + 2;
        const torsoScale = 1 + gAnim.chestBreathe;
        ctx.save();
        ctx.translate(gAnim.recoilX * 0.5, oy + waistCutY * scale);
        ctx.scale(torsoScale, 1 + gAnim.chestBreathe * 0.65);
        ctx.drawImage(
          imgCanvas,
          leftWingCutX,
          neckCutY,
          torsoSrcW,
          torsoH,
          ox + leftWingCutX * scale,
          -torsoH * scale + 2,
          torsoSrcW * scale,
          torsoH * scale
        );
        ctx.restore();

        // 3. Left & Right Laser Cannon Pod Wings (Articulated at shoulder mounts + thruster flames)
        const podPivotY = oy + sh * 0.39 * scale;
        const podSrcH = wingBottomY - neckCutY;
        const leftPivotX = ox + leftWingCutX * scale;
        const rightPivotX = ox + rightWingCutX * scale;

        // Left Pod
        ctx.save();
        ctx.translate(leftPivotX - gAnim.podShiftX, podPivotY + gAnim.podLift);
        ctx.rotate(gAnim.podSpread + gAnim.podBob);
        // Pod thruster flame
        const lNozX = -drawW * 0.11;
        const lNozY = drawH * 0.25;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(lNozX - 7.5, lNozY);
        ctx.lineTo(lNozX + 7.5, lNozY);
        ctx.lineTo(lNozX, lNozY + flameLen);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(lNozX - 3.5, lNozY);
        ctx.lineTo(lNozX + 3.5, lNozY);
        ctx.lineTo(lNozX, lNozY + flameLen * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.drawImage(
          imgCanvas,
          0,
          neckCutY,
          leftWingCutX + 1,
          podSrcH,
          -leftWingCutX * scale,
          (neckCutY - sh * 0.39) * scale,
          (leftWingCutX + 1) * scale,
          podSrcH * scale
        );
        ctx.restore();

        // Right Pod
        ctx.save();
        ctx.translate(rightPivotX + gAnim.podShiftX, podPivotY + gAnim.podLift);
        ctx.rotate(-gAnim.podSpread - gAnim.podBob);
        const rNozX = drawW * 0.105;
        const rNozY = drawH * 0.25;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(rNozX - 7.5, rNozY);
        ctx.lineTo(rNozX + 7.5, rNozY);
        ctx.lineTo(rNozX, rNozY + flameLen);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(rNozX - 3.5, rNozY);
        ctx.lineTo(rNozX + 3.5, rNozY);
        ctx.lineTo(rNozX, rNozY + flameLen * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.drawImage(
          imgCanvas,
          rightWingCutX - 1,
          neckCutY,
          sw - (rightWingCutX - 1),
          podSrcH,
          -1 * scale,
          (neckCutY - sh * 0.39) * scale,
          (sw - (rightWingCutX - 1)) * scale,
          podSrcH * scale
        );
        ctx.restore();

        // 4. Head + Sunglasses (independent neck pivot, headbutt lunge, and shades gleam)
        ctx.save();
        ctx.translate(gAnim.headThrustX, oy + neckCutY * scale + gAnim.headBobY);
        ctx.rotate(gAnim.headTilt);
        ctx.drawImage(
          imgCanvas,
          0,
          0,
          sw,
          neckCutY + 1,
          ox,
          -(neckCutY + 1) * scale,
          drawW,
          (neckCutY + 1) * scale
        );

        // Sunglasses glint & combat visor glow
        if (gAnim.glint > 0.05 || chargeTelegraph > 0.2 || castAnim > 0.25) {
          const gAlpha = Math.max(gAnim.glint * 0.85, chargeTelegraph * 0.7, castAnim * 0.55);
          ctx.fillStyle = `rgba(254, 240, 138, ${gAlpha})`;
          const lensY = -(neckCutY + 1) * scale + sh * 0.132 * scale;
          const lensH = sh * 0.036 * scale;
          ctx.fillRect(ox + sw * 0.36 * scale, lensY, sw * 0.105 * scale, lensH);
          ctx.fillRect(ox + sw * 0.53 * scale, lensY, sw * 0.105 * scale, lensH);
        }
        ctx.restore();
      }

      // Headbutt Dash Plasma Shock Cone
      if (isDashing && alphaOverride > 0.7) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.82)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(drawW * 0.18, -drawH * 0.16, radius * 0.78, -0.85, 0.85);
        ctx.stroke();
        ctx.restore();
      }

      // Emitters Glow & Star Flares (synced to animated pod positions!)
      const pulse = castAnim > 0
        ? 1.25 + Math.sin(time * 28) * 0.16
        : laserWindup > 0
          ? 0.95 + laserWindup * 0.5
          : 0.65 + Math.sin(time * 7) * 0.15;
      const emitters = getGman4LocalEmitters(drawW, drawH, useOldGt4, gAnim);
      for (const em of emitters) {
        const ex = em.lx;
        const ey = em.ly;
        const glowR = radius * (em.isCore ? 0.44 : 0.27) * pulse;
        drawFastGlow(ctx, ex, ey, glowR, '#facc15', alphaOverride * (em.isCore ? 0.88 : 0.68));
        if (castAnim > 0.18 || laserWindup > 0.55) {
          const flareAmt = Math.max(castAnim, laserWindup * 0.75);
          drawStarFlare(
            ctx,
            ex,
            ey,
            radius * (em.isCore ? 0.58 : 0.36) * Math.max(0.65, flareAmt),
            '#fef08a',
            alphaOverride
          );
        }
      }
    }
    ctx.restore();
    return;
  }

  if (enemyId === 'scientist' && loaded) {
    const { width: sw, height: sh } = loaded;
    const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
    const targetH = radius * 2.5;
    const scale = targetH / sh;
    const drawW = sw * scale;
    const drawH = targetH;
    const ox = -drawW / 2;
    const oy = -drawH / 2;

    const lobbyWave = lobbyAnim ? lobbyGagProgress(time, 0.5, 6.2, 1.1, 2.8) : 0;

    ctx.imageSmoothingEnabled = false;

    const waistY = Math.round(sh * 0.66);
    const legH = sh - waistY;
    const midX = sw / 2;
    const legSwing = isMoving ? Math.sin(walkPhase) * 0.34 : 0;
    const legLiftL = isMoving ? Math.max(0, Math.sin(walkPhase)) * 6 : 0;
    const legLiftR = isMoving ? Math.max(0, -Math.sin(walkPhase)) * 6 : 0;

    ctx.save();
    ctx.translate(ox + sw * 0.41 * scale, oy + waistY * scale - legLiftL);
    ctx.rotate(legSwing);
    ctx.drawImage(
      imgCanvas,
      0,
      waistY,
      midX + 1,
      legH,
      -sw * 0.41 * scale,
      -2,
      (midX + 1) * scale,
      legH * scale + 2
    );
    ctx.restore();

    ctx.save();
    ctx.translate(ox + sw * 0.59 * scale, oy + waistY * scale - legLiftR);
    ctx.rotate(-legSwing);
    ctx.drawImage(
      imgCanvas,
      midX - 1,
      waistY,
      sw - (midX - 1),
      legH,
      -(sw * 0.59 - (midX - 1)) * scale,
      -2,
      (sw - (midX - 1)) * scale,
      legH * scale + 2
    );
    ctx.restore();

    const breathe = 1 + Math.sin(time * 3.5) * 0.025 + (castAnim > 0 ? 0.04 * castAnim : 0);
    const bodySway = lobbyWave > 0 ? Math.sin(time * 7) * 0.07 * lobbyWave : 0;
    const clawSplitX = Math.round(sw * 0.195);
    const clawH = Math.round(sh * 0.42);

    ctx.save();
    ctx.translate(0, oy + waistY * scale);
    ctx.rotate(bodySway);
    ctx.scale(1 + (castAnim > 0 ? 0.05 * castAnim : 0), breathe);

    if (lobbyWave > 0) {
      // Draw upper body excluding the left acid claw arm
      ctx.drawImage(
        imgCanvas,
        clawSplitX,
        0,
        sw - clawSplitX,
        waistY + 2,
        ox + clawSplitX * scale,
        -(waistY + 2) * scale,
        (sw - clawSplitX) * scale,
        (waistY + 2) * scale
      );
      // Pivot & wave the left claw-hand cheerfully!
      ctx.save();
      ctx.translate(ox + clawSplitX * scale, -(waistY - sh * 0.29) * scale);
      ctx.rotate(0.42 * lobbyWave + Math.sin(time * 16) * 0.42 * lobbyWave);
      ctx.drawImage(
        imgCanvas,
        0,
        0,
        clawSplitX + 1,
        clawH,
        -clawSplitX * scale,
        -sh * 0.29 * scale,
        (clawSplitX + 1) * scale,
        clawH * scale
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        imgCanvas,
        0,
        0,
        sw,
        waistY + 2,
        ox,
        -(waistY + 2) * scale,
        drawW,
        (waistY + 2) * scale
      );
    }
    ctx.restore();

    const acidPulse = 0.6 + Math.sin(time * 9) * 0.25 + castAnim * 0.4;
    if (lobbyWave <= 0.05) {
      drawFastGlow(ctx, ox + drawW * 0.075, oy + drawH * 0.125, radius * 0.36 * acidPulse, '#a3e635', alphaOverride * 0.72);
    }
    const laserPulse = 0.65 + Math.cos(time * 9) * 0.2 + castAnim * 0.6;
    drawFastGlow(ctx, ox + drawW * 0.917, oy + drawH * 0.202, radius * 0.38 * laserPulse, '#facc15', alphaOverride * 0.8);
    if (castAnim > 0.2) {
      drawStarFlare(ctx, ox + drawW * 0.917, oy + drawH * 0.202, radius * 0.48 * Math.max(0.65, castAnim), '#fef08a', alphaOverride * 0.9);
    }

    ctx.restore();
    return;
  }

  if (enemyId === 'skull' && loaded) {
    const { width: sw, height: sh } = loaded;
    const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
    const targetH = radius * 2.52;
    const scale = targetH / sh;
    const drawW = sw * scale;
    const drawH = targetH;
    const ox = -drawW / 2;
    const oy = -drawH / 2;

    ctx.imageSmoothingEnabled = false;

    const neckY = Math.round(sh * 0.322);
    const waistY = Math.round(sh * 0.678);
    const midX = sw / 2;
    const torsoLeftX = Math.round(sw * 0.298);
    const torsoRightX = Math.round(sw * 0.702);
    const legH = sh - waistY;

    const legSwing = Math.sin(walkPhase) * 0.48;
    const legLiftL = Math.max(0, Math.sin(walkPhase)) * 7;
    const legLiftR = Math.max(0, -Math.sin(walkPhase)) * 7;
    const armSwing = Math.sin(walkPhase) * 0.42;

    // Left Leg (strictly torsoLeftX .. midX below waistY)
    const legLSrcX = Math.max(0, torsoLeftX - 1);
    const legLSrcW = Math.max(2, midX + 1 - legLSrcX);
    const legLPivotX = (torsoLeftX + midX) * 0.5;
    ctx.save();
    ctx.translate(ox + legLPivotX * scale, oy + waistY * scale - legLiftL);
    ctx.rotate(legSwing);
    ctx.drawImage(
      imgCanvas,
      legLSrcX,
      waistY,
      legLSrcW,
      legH,
      (legLSrcX - legLPivotX) * scale,
      -2,
      legLSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    // Right Leg (strictly midX .. torsoRightX below waistY)
    const legRSrcX = Math.max(0, midX - 1);
    const legRSrcEnd = Math.min(sw, torsoRightX + 1);
    const legRSrcW = Math.max(2, legRSrcEnd - legRSrcX);
    const legRPivotX = (midX + torsoRightX) * 0.5;
    ctx.save();
    ctx.translate(ox + legRPivotX * scale, oy + waistY * scale - legLiftR);
    ctx.rotate(-legSwing);
    ctx.drawImage(
      imgCanvas,
      legRSrcX,
      waistY,
      legRSrcW,
      legH,
      (legRSrcX - legRPivotX) * scale,
      -2,
      legRSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    const lobbyChomp = lobbyAnim ? lobbyGagProgress(time, 3.0, 6.0, 1.3, 2.2) : 0;
    const armH = waistY - neckY;
    const shoulderY = oy + (neckY + sh * 0.04) * scale;
    ctx.save();
    ctx.translate(ox + torsoLeftX * scale, shoulderY);
    ctx.rotate(armSwing - (acidTelegraph > 0 ? 0.6 : 0) + lobbyChomp * 0.75);
    ctx.drawImage(
      imgCanvas,
      0,
      neckY,
      torsoLeftX + 1,
      armH,
      -torsoLeftX * scale,
      -sh * 0.04 * scale,
      (torsoLeftX + 1) * scale,
      armH * scale
    );
    ctx.restore();

    const torsoW = torsoRightX - torsoLeftX;
    const torsoH = waistY - neckY;
    ctx.drawImage(
      imgCanvas,
      torsoLeftX,
      neckY,
      torsoW,
      torsoH,
      ox + torsoLeftX * scale,
      oy + neckY * scale,
      torsoW * scale,
      torsoH * scale
    );

    const headTilt =
      acidTelegraph > 0
        ? -0.22 * acidTelegraph
        : lobbyChomp > 0
          ? -0.32 * lobbyChomp + Math.sin(time * 22) * 0.12 * lobbyChomp
          : Math.sin(walkPhase * 2) * 0.06;
    ctx.save();
    ctx.translate(0, oy + neckY * scale);
    ctx.rotate(headTilt);
    ctx.drawImage(
      imgCanvas,
      0,
      0,
      sw,
      neckY,
      ox,
      -neckY * scale,
      drawW,
      neckY * scale
    );
    ctx.restore();

    ctx.save();
    ctx.translate(ox + torsoRightX * scale, shoulderY);
    ctx.rotate(-armSwing - (acidTelegraph > 0 ? 0.6 : 0) - lobbyChomp * 0.75);
    ctx.drawImage(
      imgCanvas,
      torsoRightX - 1,
      neckY,
      sw - (torsoRightX - 1),
      armH,
      -1 * scale,
      -sh * 0.04 * scale,
      (sw - (torsoRightX - 1)) * scale,
      armH * scale
    );
    ctx.restore();

    if (acidTelegraph > 0 || lobbyChomp > 0.25) {
      const glowStrength = Math.max(acidTelegraph, lobbyChomp * 0.8);
      drawFastGlow(ctx, 0, oy + drawH * 0.24, radius * 0.55 * glowStrength, '#bef264', alphaOverride * 0.85);
    }

    ctx.restore();
    return;
  }

  if (enemyId === 'detainer' && loaded) {
    // Astro warp speed trails when rushing
    if (isMoving && alphaOverride > 0.7) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#fb923c';
      ctx.globalAlpha = alphaOverride * 0.34;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(-radius * (0.6 + i * 0.38), (i - 1) * 14, radius * 0.42, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const { width: sw, height: sh, bounds } = loaded;
    const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
    const targetH = radius * 2.55;
    const scale = targetH / sh;
    const drawH = targetH;
    const { neckY, waistY, torsoLeftX, torsoRightX, centerX } = bounds;
    const midX = centerX;
    const ox = -midX * scale;
    const oy = -drawH / 2;

    ctx.imageSmoothingEnabled = false;

    const legH = sh - waistY;
    const hipY = oy + waistY * scale;
    const legSwing = isMoving ? Math.sin(walkPhase) * 0.52 : 0;
    const legLiftL = isMoving ? Math.max(0, Math.sin(walkPhase)) * 7 : 0;
    const legLiftR = isMoving ? Math.max(0, -Math.sin(walkPhase)) * 7 : 0;

    // 1. Left Leg
    const legLSrcX = Math.max(0, torsoLeftX - 1);
    const legLSrcW = Math.max(2, midX + 1 - legLSrcX);
    const legLPivotX = (torsoLeftX + midX) * 0.5;
    ctx.save();
    ctx.translate(ox + legLPivotX * scale, hipY - legLiftL);
    ctx.rotate(legSwing);
    ctx.drawImage(
      imgCanvas,
      legLSrcX,
      waistY,
      legLSrcW,
      legH,
      (legLSrcX - legLPivotX) * scale,
      -2,
      legLSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    // 2. Right Leg
    const legRSrcX = Math.max(0, midX - 1);
    const legRSrcEnd = Math.min(sw, torsoRightX + 1);
    const legRSrcW = Math.max(2, legRSrcEnd - legRSrcX);
    const legRPivotX = (midX + torsoRightX) * 0.5;
    ctx.save();
    ctx.translate(ox + legRPivotX * scale, hipY - legLiftR);
    ctx.rotate(-legSwing);
    ctx.drawImage(
      imgCanvas,
      legRSrcX,
      waistY,
      legRSrcW,
      legH,
      (legRSrcX - legRPivotX) * scale,
      -2,
      legRSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    const swingWave = attackSwing > 0 ? Math.sin(attackSwing * Math.PI) : 0;
    const castWave = castAnim > 0 ? Math.sin(castAnim * Math.PI) : 0;
    const lobbyJuggle = lobbyAnim ? lobbyGagProgress(time, 1.1, 6.6, 1.2, 3.4) : 0;
    const juggleStep = (time * 3.4) % 3;
    const jugglePhase = (juggleStep / 3) * Math.PI * 2;

    // 3. Left Arm + Claw (0 .. torsoLeftX+1, neckY .. 0.85*sh)
    const armH = Math.min(sh - neckY, Math.round(sh * 0.54));
    const shoulderY = oy + (neckY + sh * 0.05) * scale;
    const leftArmAngle =
      attackSwing > 0
        ? 0.45 * swingWave
        : detainerLaserActive
          ? -1.05
          : lobbyJuggle > 0
            ? -0.45 * lobbyJuggle + Math.sin(jugglePhase + 0.5) * 0.52 * lobbyJuggle
            : isMoving
              ? Math.sin(walkPhase) * 0.35
              : Math.sin(time * 3) * 0.05;
    ctx.save();
    ctx.translate(ox + torsoLeftX * scale, shoulderY);
    ctx.rotate(leftArmAngle);
    ctx.drawImage(
      imgCanvas,
      0,
      neckY,
      torsoLeftX + 1,
      armH,
      -torsoLeftX * scale,
      -sh * 0.05 * scale,
      (torsoLeftX + 1) * scale,
      armH * scale
    );
    ctx.restore();

    // 4. Torso + Head + Back Shoulder Claw + Right Arm
    // Head + Torso (0..torsoRightX+1 for head, torsoLeftX..torsoRightX for torso)
    const torsoW = torsoRightX - torsoLeftX + 2;
    const torsoH = waistY - neckY + 3;
    ctx.drawImage(
      imgCanvas,
      torsoLeftX - 1,
      neckY,
      torsoW,
      torsoH,
      ox + (torsoLeftX - 1) * scale,
      oy + neckY * scale,
      torsoW * scale,
      torsoH * scale
    );

    const headBob = Math.sin(time * 3.4) * 1.3;
    const headTilt = lobbyJuggle > 0 ? Math.sin(jugglePhase) * 0.1 * lobbyJuggle : 0;
    ctx.save();
    ctx.translate(0, oy + neckY * scale + headBob);
    ctx.rotate(headTilt);
    ctx.drawImage(
      imgCanvas,
      0,
      0,
      torsoRightX + 1,
      neckY + 2,
      ox,
      -(neckY + 2) * scale,
      (torsoRightX + 1) * scale,
      (neckY + 2) * scale
    );
    ctx.restore();

    // Right side (Back Claw + Right Arm) with punch thrust, laser aim, and juggle motion
    const rightSpanW = sw - (torsoRightX - 1);
    const rightSideH = Math.min(sh, Math.round(sh * 0.86));
    const rightThrust =
      attackSwing > 0
        ? 18 * swingWave
        : detainerLaserActive
          ? 6
          : lobbyJuggle > 0
            ? Math.cos(jugglePhase) * 4 * lobbyJuggle
            : 0;
    const rightPivotAngle =
      attackSwing > 0
        ? -0.38 * swingWave
        : detainerLaserActive
          ? -0.18
          : lobbyJuggle > 0
            ? -0.18 * lobbyJuggle - Math.sin(jugglePhase - 0.6) * 0.34 * lobbyJuggle
            : castAnim > 0
              ? -0.12 * castWave
              : 0;
    ctx.save();
    ctx.translate(ox + (torsoRightX - 1) * scale + rightThrust, oy + neckY * scale);
    ctx.rotate(rightPivotAngle);
    ctx.drawImage(
      imgCanvas,
      torsoRightX - 1,
      0,
      rightSpanW,
      rightSideH,
      0,
      -neckY * scale,
      rightSpanW * scale,
      rightSideH * scale
    );
    ctx.restore();

    // 5. Three Detainer Claw Positions (Left Hand = 0, Right Hand = 1, Back Claw = 2), matching exact yellow bars & tracking arm rotation
    const leftPivotX = ox + torsoLeftX * scale;
    const leftRelX = (sw * 0.106 - torsoLeftX) * scale;
    const leftRelY = oy + sh * 0.733 * scale - shoulderY;
    const cosL = Math.cos(leftArmAngle);
    const sinL = Math.sin(leftArmAngle);
    const leftClawX = leftPivotX + leftRelX * cosL - leftRelY * sinL;
    const leftClawY = shoulderY + leftRelX * sinL + leftRelY * cosL;

    const rightPivotX = ox + (torsoRightX - 1) * scale + rightThrust;
    const rightPivotY = oy + neckY * scale;
    const cosR = Math.cos(rightPivotAngle);
    const sinR = Math.sin(rightPivotAngle);
    const rHandRelX = (sw * 0.664 - (torsoRightX - 1)) * scale;
    const rHandRelY = (sh * 0.732 - neckY) * scale;
    const bClawRelX = (sw * 0.899 - (torsoRightX - 1)) * scale;
    const bClawRelY = (sh * 0.220 - neckY) * scale;

    const clawCoords: [number, number][] = [
      [leftClawX, leftClawY],
      [
        rightPivotX + rHandRelX * cosR - rHandRelY * sinR,
        rightPivotY + rHandRelX * sinR + rHandRelY * cosR,
      ],
      [
        rightPivotX + bClawRelX * cosR - bClawRelY * sinR,
        rightPivotY + bClawRelX * sinR + bClawRelY * cosR,
      ],
    ];

    const clawPulse = detainerLaserActive ? 1.35 + Math.sin(time * 24) * 0.25 : 0.65 + Math.sin(time * 8) * 0.15 + castAnim * 0.45;
    for (let s = 0; s < 3; s++) {
      const [cx, cy] = clawCoords[s];
      drawFastGlow(ctx, cx, cy, radius * 0.28 * clawPulse, '#fbbf24', alphaOverride * 0.75);
      if (detainerLaserActive && s < 2) {
        drawStarFlare(ctx, cx, cy, radius * 0.42, '#fde047', alphaOverride * 0.9);
      }
    }

    // 6. Render Caught Player Orbs held inside his 3 claws!
    for (const orb of detainerHeldOrbs) {
      const [cx, cy] = clawCoords[orb.slot] ?? clawCoords[0];
      const wobble = Math.sin(time * 16 + orb.slot * 2.1) * 2.5;
      drawFastGlow(ctx, cx + wobble, cy, radius * 0.34, orb.color, alphaOverride * 0.85);
      ctx.save();
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.arc(cx + wobble, cy, radius * 0.21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = orb.coreColor;
      ctx.beginPath();
      ctx.arc(cx + wobble, cy, radius * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lobby gag: Astro Deteiner juggles a bright YELLOW orb between his moving arms & back claw!
    if (lobbyJuggle > 0.1) {
      const seq = [0, 2, 1];
      const idxA = seq[Math.floor(juggleStep) % 3];
      const idxB = seq[(Math.floor(juggleStep) + 1) % 3];
      const frac = juggleStep - Math.floor(juggleStep);
      const smooth = frac * frac * (3 - 2 * frac);
      const [ax, ay] = clawCoords[idxA];
      const [bx, by] = clawCoords[idxB];
      const jx = ax + (bx - ax) * smooth;
      const jy = ay + (by - ay) * smooth - Math.sin(frac * Math.PI) * radius * 0.42;
      drawFastGlow(ctx, jx, jy, radius * 0.38 * lobbyJuggle, '#facc15', alphaOverride * 0.9);
      ctx.save();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(jx, jy, radius * 0.2 * lobbyJuggle, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(jx, jy, radius * 0.1 * lobbyJuggle, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  if (enemyId === 'astroufo' && loaded) {
    const isBroken = !!opts.astroBroken;
    const isRedCombo = !!opts.astroRedCombo;
    const isLaserActive = !!opts.astroLaserActive;
    const blasterAnim = opts.astroBlasterAnim ?? 0;

    if (isDashing && alphaOverride > 0.65) {
      ctx.save();
      ctx.fillStyle = isRedCombo ? 'rgba(220, 38, 38, 0.45)' : 'rgba(239, 68, 68, 0.36)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(-radius * (0.65 + i * 0.4), (i - 1) * 14, radius * 0.48, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const { width: sw, height: sh, bounds } = loaded;
    const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
    const targetH = radius * 2.52;
    const scale = targetH / sh;
    const drawW = sw * scale;
    const drawH = targetH;
    const { neckY, waistY, torsoLeftX, torsoRightX, centerX } = bounds;
    const midX = centerX;
    const ox = -midX * scale;
    const oy = -drawH / 2;

    ctx.imageSmoothingEnabled = false;

    const legH = sh - waistY;
    const hipY = oy + waistY * scale;
    const legSwing =
      astroFall > 0
        ? 0.18 * astroFall
        : isDashing
          ? -0.45
          : isMoving
            ? Math.sin(walkPhase) * 0.46
            : 0;
    const legLiftL = astroFall > 0 ? 0 : isMoving ? Math.max(0, Math.sin(walkPhase)) * 6 : 0;
    const legLiftR = astroFall > 0 ? 0 : isMoving ? Math.max(0, -Math.sin(walkPhase)) * 6 : 0;

    const swingWave = attackSwing > 0 ? Math.sin(attackSwing * Math.PI) : 0;
    const blasterWave = blasterAnim > 0 ? Math.sin(blasterAnim * Math.PI) : 0;
    const castWave = castAnim > 0 ? Math.sin(castAnim * Math.PI) : 0;
    const lobbyScan = lobbyAnim ? lobbyGagProgress(time, 0.9, 6.2, 1.0, 2.8) : 0;

    if (isBroken) {
      // Multi-layer transparent red overlay silhouettes behind & around Broken Astro UFO (no neon bloom!)
      if (isRedCombo && alphaOverride > 0.3) {
        const layerOffsets: [number, number, number, number][] = [
          [-9, -3, 1.14, 0.24],
          [-5, 2, 1.11, 0.26],
          [6, -2, 1.09, 0.26],
          [3, 4, 1.07, 0.28],
          [0, 0, 1.04, 0.3],
        ];
        for (const [lx, ly, sc, a] of layerOffsets) {
          const jitterX = lx + Math.sin(time * 34 + sc * 12) * 2.5;
          const jitterY = ly + Math.cos(time * 28 + sc * 9) * 2.0;
          ctx.save();
          ctx.globalAlpha = alphaOverride * a;
          ctx.translate(jitterX, jitterY);
          ctx.scale(sc, sc);
          ctx.drawImage(loaded.redCanvas, ox, oy, drawW, drawH);
          ctx.restore();
        }
      }

      // 1. Legs (limp stride or dash)
      const legLSrcX = Math.max(0, torsoLeftX - 1);
      const legLSrcW = Math.max(2, midX + 1 - legLSrcX);
      const legLPivotX = (torsoLeftX + midX) * 0.5;
      ctx.save();
      ctx.translate(ox + legLPivotX * scale, hipY - legLiftL);
      ctx.rotate(legSwing);
      ctx.drawImage(
        imgCanvas,
        legLSrcX,
        waistY,
        legLSrcW,
        legH,
        (legLSrcX - legLPivotX) * scale,
        -2,
        legLSrcW * scale,
        legH * scale + 2
      );
      ctx.restore();

      const legRSrcX = Math.max(0, midX - 1);
      const legRSrcEnd = Math.min(sw, torsoRightX + 1);
      const legRSrcW = Math.max(2, legRSrcEnd - legRSrcX);
      const legRPivotX = (midX + torsoRightX) * 0.5;
      ctx.save();
      ctx.translate(ox + legRPivotX * scale, hipY - legLiftR);
      ctx.rotate(-legSwing);
      ctx.drawImage(
        imgCanvas,
        legRSrcX,
        waistY,
        legRSrcW,
        legH,
        (legRSrcX - legRPivotX) * scale,
        -2,
        legRSrcW * scale,
        legH * scale + 2
      );
      ctx.restore();

      // 2. Torso + Broken Arm Stumps (no arms, no blaster!)
      const torsoH = waistY - neckY + 3;
      const breatheY = 1 + Math.sin(time * 4.2) * 0.025;
      ctx.save();
      ctx.translate(0, oy + waistY * scale);
      ctx.scale(1, breatheY);
      ctx.drawImage(imgCanvas, 0, neckY, sw, torsoH, ox, -torsoH * scale + 2, drawW, torsoH * scale);
      ctx.restore();

      // 3. Head + Crown + Glowing Red Eyes
      const headTilt =
        astroFall > 0
          ? 0.14 * astroFall
          : isRedCombo
            ? 0.08 + Math.sin(time * 28) * 0.05
            : isLaserActive
              ? -0.06
              : hitFlash > 0
                ? -0.18
                : Math.sin(time * 3.5) * 0.04;
      ctx.save();
      ctx.translate(0, oy + neckY * scale);
      ctx.rotate(headTilt);
      ctx.drawImage(imgCanvas, 0, 0, sw, neckY + 2, ox, -(neckY + 2) * scale, drawW, (neckY + 2) * scale);
      if (isLaserActive || chargeTelegraph > 0) {
        const eyeY = -(neckY + 2) * scale + sh * 0.21 * scale;
        drawFastGlow(
          ctx,
          0,
          eyeY,
          radius * (isLaserActive ? 0.45 : 0.32 + chargeTelegraph * 0.2),
          '#ef4444',
          alphaOverride * 0.85
        );
      }
      ctx.restore();

      // Top red translucent layers on Broken Astro UFO during Dash Combo (no glow!)
      if (isRedCombo && alphaOverride > 0.3) {
        for (const [lx, ly, sc, a] of [
          [-3, -1, 1.02, 0.26],
          [3, 1, 1.05, 0.22],
        ] as const) {
          ctx.save();
          ctx.globalAlpha = alphaOverride * a;
          ctx.translate(lx, ly);
          ctx.scale(sc, sc);
          ctx.drawImage(loaded.redCanvas, ox, oy, drawW, drawH);
          ctx.restore();
        }
      }
    } else {
      // Normal Astro UFO: Legs + Left Arm + Torso + Head/Visor + Blaster Right Arm
      const legLSrcX = torsoLeftX;
      const legLSrcW = Math.max(2, midX + 1 - legLSrcX);
      const legLPivotX = (torsoLeftX + midX) * 0.5;
      ctx.save();
      ctx.translate(ox + legLPivotX * scale, hipY - legLiftL);
      ctx.rotate(legSwing);
      ctx.drawImage(
        imgCanvas,
        legLSrcX,
        waistY,
        legLSrcW,
        legH,
        (legLSrcX - legLPivotX) * scale,
        -2,
        legLSrcW * scale,
        legH * scale + 2
      );
      ctx.restore();

      const legRSrcX = Math.max(0, midX - 1);
      const legRSrcEnd = Math.min(sw, torsoRightX + 1);
      const legRSrcW = Math.max(2, legRSrcEnd - legRSrcX);
      const legRPivotX = (midX + torsoRightX) * 0.5;
      ctx.save();
      ctx.translate(ox + legRPivotX * scale, hipY - legLiftR);
      ctx.rotate(-legSwing);
      ctx.drawImage(
        imgCanvas,
        legRSrcX,
        waistY,
        legRSrcW,
        legH,
        (legRSrcX - legRPivotX) * scale,
        -2,
        legRSrcW * scale,
        legH * scale + 2
      );
      ctx.restore();

      // Left Arm (0 .. torsoLeftX, neckY .. waistY)
      const shoulderY = oy + (neckY + sh * 0.05) * scale;
      const leftArmH = Math.max(2, waistY - neckY);
      const leftArmAngle = isDashing
        ? 0.55
        : attackSwing > 0
          ? -1.45 * swingWave
          : blasterAnim > 0
            ? 0.28 * blasterWave
            : isMoving
              ? Math.sin(walkPhase) * 0.38
              : Math.sin(time * 2.7) * 0.05;
      const leftThrust = attackSwing > 0 ? 16 * swingWave : 0;
      ctx.save();
      ctx.translate(ox + torsoLeftX * scale + leftThrust, shoulderY);
      ctx.rotate(leftArmAngle);
      ctx.drawImage(
        imgCanvas,
        0,
        neckY,
        torsoLeftX,
        leftArmH,
        -torsoLeftX * scale,
        -sh * 0.05 * scale,
        torsoLeftX * scale,
        leftArmH * scale
      );
      ctx.restore();

      // Torso (torsoLeftX .. torsoRightX + 1)
      const torsoW = torsoRightX - torsoLeftX + 1;
      const torsoH = waistY - neckY + 3;
      const breathe = 1 + Math.sin(time * 3.2) * 0.022;
      ctx.save();
      ctx.translate(0, oy + waistY * scale);
      ctx.scale(1, breathe);
      ctx.drawImage(
        imgCanvas,
        torsoLeftX,
        neckY,
        torsoW,
        torsoH,
        ox + torsoLeftX * scale,
        -torsoH * scale + 2,
        torsoW * scale,
        torsoH * scale
      );
      ctx.restore();

      // Head + Astro Helmet + Red Visor
      const headSrcX = Math.max(0, torsoLeftX - 7);
      const headSrcEnd = Math.min(sw, torsoRightX + 7);
      const headSrcW = Math.max(2, headSrcEnd - headSrcX);
      const headTilt =
        hitFlash > 0
          ? -0.18
          : isLaserActive
            ? 0.06
            : lobbyScan > 0
              ? Math.sin(time * 5.2) * 0.14 * lobbyScan
              : Math.sin(time * 2.4) * 0.03;
      ctx.save();
      ctx.translate(0, oy + neckY * scale + Math.sin(time * 3.2) * 1.1);
      ctx.rotate(headTilt);
      ctx.drawImage(
        imgCanvas,
        headSrcX,
        0,
        headSrcW,
        neckY + 2,
        ox + headSrcX * scale,
        -(neckY + 2) * scale,
        headSrcW * scale,
        (neckY + 2) * scale
      );
      if (isLaserActive || lobbyScan > 0.2 || castAnim > 0.2) {
        const visorY = -(neckY + 2) * scale + sh * 0.21 * scale;
        drawFastGlow(
          ctx,
          0,
          visorY,
          radius * (isLaserActive ? 0.56 : 0.34),
          '#ef4444',
          alphaOverride * (isLaserActive ? 0.92 : 0.58)
        );
        if (isLaserActive) {
          drawStarFlare(ctx, 0, visorY, radius * 0.46, '#fca5a5', alphaOverride * 0.9);
        }
      }
      ctx.restore();

      // Right Arm + Red Blaster (torsoRightX + 1 .. sw, neckY .. 0.84*sh)
      const rightArmSrcX = Math.min(sw - 2, torsoRightX + 1);
      const rightArmSrcW = Math.max(2, sw - rightArmSrcX);
      const rightArmH = Math.max(2, Math.min(sh - neckY, Math.round(sh * 0.54)));
      const rightArmAngle = isDashing
        ? 0.45
        : attackSwing > 0
          ? -1.25 * swingWave
          : blasterAnim > 0
            ? -1.15 * blasterWave - 0.15
            : lobbyScan > 0
              ? -0.55 * lobbyScan
              : isMoving
                ? -Math.sin(walkPhase) * 0.32
                : -0.08 + Math.sin(time * 2.7) * 0.04;
      const rightThrust =
        attackSwing > 0 ? 18 * swingWave : blasterAnim > 0 ? -7 * Math.max(0, blasterAnim - 0.3) : 0;
      ctx.save();
      ctx.translate(ox + torsoRightX * scale + rightThrust, shoulderY);
      ctx.rotate(rightArmAngle);
      ctx.drawImage(
        imgCanvas,
        rightArmSrcX,
        neckY,
        rightArmSrcW,
        rightArmH,
        1 * scale,
        -sh * 0.05 * scale,
        rightArmSrcW * scale,
        rightArmH * scale
      );
      const muzzleX = (sw * 0.83 - torsoRightX) * scale;
      const muzzleY = (sh * 0.72 - (neckY + sh * 0.05)) * scale;
      if (blasterAnim > 0.12 || castWave > 0.25) {
        const flareAmt = Math.max(blasterAnim, castWave * 0.7);
        drawFastGlow(ctx, muzzleX, muzzleY, radius * 0.48 * flareAmt, '#ef4444', alphaOverride * 0.9);
        drawStarFlare(ctx, muzzleX, muzzleY, radius * 0.4 * flareAmt, '#fca5a5', alphaOverride);
      }
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  if (enemyId === 'astrojuggernaut' && loaded) {
    const juggLaserActive = !!opts.juggLaserActive;
    const juggMegaShotAnim = opts.juggMegaShotAnim ?? 0;
    const shieldRatio = opts.shieldRatio ?? 0;

    if ((isDashing || juggMegaDashActive) && alphaOverride > 0.65) {
      ctx.save();
      ctx.fillStyle = juggMegaDashActive ? 'rgba(245, 158, 11, 0.52)' : 'rgba(239, 68, 68, 0.42)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(-radius * (0.65 + i * 0.42), (i - 1) * 14, radius * (juggMegaDashActive ? 0.68 : 0.5), 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (juggMegaDashActive) {
        drawFastGlow(ctx, 0, 0, radius * 1.35, '#f59e0b', alphaOverride * 0.45);
      }
      ctx.restore();
    }

    const { width: sw, height: sh } = loaded;
    const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
    const targetH = radius * 2.55;
    const scale = targetH / sh;
    const drawH = targetH;
    // Exact anatomical bounds so right arm & shoulder caps rotate cleanly as one piece
    const juggTorsoLeftX = Math.round(sw * 0.354);
    const juggTorsoRightX = Math.round(sw * 0.729);
    const juggCenterX = Math.round(sw * 0.542);
    const juggNeckY = Math.round(sh * 0.276);
    const juggWaistY = Math.round(sh * 0.603);
    const armTopY = Math.round(sh * 0.25);
    const ox = -juggCenterX * scale;
    const oy = -drawH / 2;

    ctx.imageSmoothingEnabled = false;

    const legH = sh - juggWaistY;
    const hipY = oy + juggWaistY * scale;
    const legSwing = isDashing ? -0.46 : isMoving ? Math.sin(walkPhase) * 0.46 : 0;
    const legLiftL = isMoving ? Math.max(0, Math.sin(walkPhase)) * 7 : 0;
    const legLiftR = isMoving ? Math.max(0, -Math.sin(walkPhase)) * 7 : 0;

    // 1. Left Leg
    const legLSrcX = juggTorsoLeftX;
    const legLSrcW = Math.max(2, juggCenterX + 1 - legLSrcX);
    const legLPivotX = (juggTorsoLeftX + juggCenterX) * 0.5;
    ctx.save();
    ctx.translate(ox + legLPivotX * scale, hipY - legLiftL);
    ctx.rotate(legSwing);
    ctx.drawImage(
      imgCanvas,
      legLSrcX,
      juggWaistY,
      legLSrcW,
      legH,
      (legLSrcX - legLPivotX) * scale,
      -2,
      legLSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    // 2. Right Leg
    const legRSrcX = Math.max(0, juggCenterX - 1);
    const legRSrcEnd = juggTorsoRightX;
    const legRSrcW = Math.max(2, legRSrcEnd - legRSrcX);
    const legRPivotX = (juggCenterX + juggTorsoRightX) * 0.5;
    ctx.save();
    ctx.translate(ox + legRPivotX * scale, hipY - legLiftR);
    ctx.rotate(-legSwing);
    ctx.drawImage(
      imgCanvas,
      legRSrcX,
      juggWaistY,
      legRSrcW,
      legH,
      (legRSrcX - legRPivotX) * scale,
      -2,
      legRSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    const swingWave = attackSwing > 0 ? Math.sin(attackSwing * Math.PI) : 0;
    const shotWave = juggMegaShotAnim > 0 ? Math.sin(juggMegaShotAnim * Math.PI) : 0;
    const castWave = castAnim > 0 ? Math.sin(castAnim * Math.PI) : 0;
    const lobbyEmote = lobbyAnim ? lobbyGagProgress(time, 0.7, 6.4, 1.0, 3.0) : 0;
    const shoulderSrcY = Math.round(sh * 0.31);
    const shoulderY = oy + shoulderSrcY * scale;

    // 3. Viewer's Left Heavy Cannon Arm (pivoted separately at left shoulder; lower section stops before leg X!)
    const armSplitY = Math.round(sh * 0.448);
    const leftUpperH = Math.max(2, armSplitY - armTopY);
    const leftLowerH = Math.max(2, Math.round(sh * 0.965) - armSplitY);
    const leftUpperSrcW = Math.min(sw, juggTorsoLeftX + 1);
    const leftLowerSrcW = Math.max(2, juggTorsoLeftX - 1);
    let leftArmAngle = isMoving ? Math.sin(walkPhase) * 0.34 : -0.06 + Math.sin(time * 2.5) * 0.05;
    let leftThrust = 0;
    if (juggStunned) {
      leftArmAngle = 0.24 + Math.sin(time * 6) * 0.08;
    } else if (juggSpinActive) {
      leftArmAngle = 1.25;
      leftThrust = 8;
    } else if (juggMegaDashActive) {
      leftArmAngle = 0.82;
    } else if (isDashing) {
      leftArmAngle = 0.58;
    } else if (juggRamWindup > 0) {
      leftArmAngle = 0.65 * juggRamWindup;
    } else if (juggMegaShotAnim > 0) {
      leftArmAngle = -1.18 * shotWave - 0.15;
      leftThrust = -9 * Math.max(0, juggMegaShotAnim - 0.3);
    } else if (attackSwing > 0) {
      leftArmAngle = 0.55 * swingWave;
    } else if (juggLaserActive) {
      leftArmAngle = 0.52 + Math.sin(time * 32) * 0.04;
    } else if (castAnim > 0) {
      leftArmAngle = 0.9 * castWave;
    } else if (lobbyEmote > 0) {
      leftArmAngle = -1.42 * lobbyEmote;
      leftThrust = 6 * lobbyEmote;
    }

    ctx.save();
    ctx.translate(ox + juggTorsoLeftX * scale + leftThrust, shoulderY);
    ctx.rotate(leftArmAngle);
    ctx.drawImage(
      imgCanvas,
      0,
      armTopY,
      leftUpperSrcW,
      leftUpperH,
      -juggTorsoLeftX * scale,
      (armTopY - shoulderSrcY) * scale,
      leftUpperSrcW * scale,
      leftUpperH * scale
    );
    ctx.drawImage(
      imgCanvas,
      0,
      armSplitY,
      leftLowerSrcW,
      leftLowerH,
      -juggTorsoLeftX * scale,
      (armSplitY - shoulderSrcY) * scale,
      leftLowerSrcW * scale,
      leftLowerH * scale
    );
    const cannonMuzzleX = (sw * 0.25 - juggTorsoLeftX) * scale;
    const cannonMuzzleY = (sh * 0.82 - shoulderSrcY) * scale;
    if (juggMegaShotAnim > 0.1 || juggSpinActive || lobbyEmote > 0.25) {
      const mAmt = juggMegaShotAnim > 0.1 ? Math.max(0.55, juggMegaShotAnim) : juggSpinActive ? 0.9 : lobbyEmote;
      drawFastGlow(ctx, cannonMuzzleX, cannonMuzzleY, radius * 0.56 * mAmt, '#ef4444', alphaOverride * 0.92);
      drawStarFlare(ctx, cannonMuzzleX, cannonMuzzleY, radius * 0.44 * mAmt, '#fecaca', alphaOverride);
    }
    ctx.restore();

    // 4. Torso
    const torsoW = Math.max(2, juggTorsoRightX - juggTorsoLeftX);
    const torsoH = Math.max(2, juggWaistY - juggNeckY + 3);
    const breathe = 1 + Math.sin(time * 3.1) * 0.025;
    ctx.save();
    ctx.translate(0, oy + juggWaistY * scale);
    ctx.scale(1, breathe);
    ctx.drawImage(
      imgCanvas,
      juggTorsoLeftX,
      juggNeckY,
      torsoW,
      torsoH,
      ox + juggTorsoLeftX * scale,
      -torsoH * scale + 2,
      torsoW * scale,
      torsoH * scale
    );
    ctx.restore();

    // 5. Spiked Helmet + Red Visor Head
    const headSrcX = Math.round(sw * 0.375);
    const headSrcEnd = Math.round(sw * 0.677);
    const headSrcW = Math.max(2, headSrcEnd - headSrcX);
    const headSrcH = juggNeckY;
    const headTilt =
      hitFlash > 0
        ? -0.18
        : juggStunned
          ? 0.14 + Math.sin(time * 7.5) * 0.12
          : juggLaserActive
            ? 0.06
            : lobbyEmote > 0
              ? -0.12 * lobbyEmote
              : Math.sin(time * 2.2) * 0.03;
    ctx.save();
    ctx.translate(0, oy + juggNeckY * scale + Math.sin(time * 3.1) * 1.2);
    ctx.rotate(headTilt);
    ctx.drawImage(
      imgCanvas,
      headSrcX,
      0,
      headSrcW,
      headSrcH,
      ox + headSrcX * scale,
      -headSrcH * scale,
      headSrcW * scale,
      headSrcH * scale
    );
    const visorY = -headSrcH * scale + sh * 0.20 * scale;
    if (juggLaserActive || chargeTelegraph > 0 || juggRamWindup > 0 || lobbyEmote > 0.2) {
      const eGlow = juggLaserActive ? 0.62 : Math.max(0.36, 0.52 * Math.max(chargeTelegraph, juggRamWindup, lobbyEmote));
      drawFastGlow(ctx, 0, visorY, radius * eGlow, '#ef4444', alphaOverride * 0.92);
      if (juggLaserActive || lobbyEmote > 0.45) {
        drawStarFlare(ctx, 0, visorY, radius * (juggLaserActive ? 0.5 : 0.34), '#fca5a5', alphaOverride * 0.9);
      }
    }
    ctx.restore();

    // 6. Viewer's Right Armored Claw Arm (pivoted separately at right shoulder; lower section starts past leg X!)
    const rightUpperSrcX = Math.round(sw * 0.688);
    const rightUpperSrcW = Math.max(2, sw - rightUpperSrcX);
    const rightUpperH = Math.max(2, armSplitY - armTopY);
    const rightLowerSrcX = juggTorsoRightX;
    const rightLowerSrcW = Math.max(2, sw - rightLowerSrcX);
    const rightLowerH = Math.max(2, Math.round(sh * 0.97) - armSplitY);
    let rightArmAngle = isMoving ? -Math.sin(walkPhase) * 0.34 : 0.08 - Math.sin(time * 2.5) * 0.05;
    let rightThrust = 0;
    if (juggStunned) {
      rightArmAngle = -0.24 - Math.sin(time * 6) * 0.08;
    } else if (juggSpinActive) {
      rightArmAngle = -1.25;
      rightThrust = 8;
    } else if (juggMegaDashActive) {
      rightArmAngle = -0.95;
      rightThrust = 14;
    } else if (isDashing) {
      rightArmAngle = 0.52;
    } else if (juggRamWindup > 0) {
      rightArmAngle = 0.72 * juggRamWindup;
    } else if (attackSwing > 0) {
      rightArmAngle = -1.65 * swingWave;
      rightThrust = 24 * swingWave;
    } else if (juggMegaShotAnim > 0) {
      rightArmAngle = 0.42 * shotWave;
    } else if (juggLaserActive) {
      rightArmAngle = -0.52 - Math.sin(time * 32) * 0.04;
    } else if (castAnim > 0) {
      rightArmAngle = -0.9 * castWave;
    } else if (lobbyEmote > 0) {
      rightArmAngle = -0.75 * lobbyEmote + Math.sin(time * 10) * 0.12 * lobbyEmote;
    }

    ctx.save();
    ctx.translate(ox + juggTorsoRightX * scale + rightThrust, shoulderY);
    ctx.rotate(rightArmAngle);
    ctx.drawImage(
      imgCanvas,
      rightUpperSrcX,
      armTopY,
      rightUpperSrcW,
      rightUpperH,
      (rightUpperSrcX - juggTorsoRightX) * scale,
      (armTopY - shoulderSrcY) * scale,
      rightUpperSrcW * scale,
      rightUpperH * scale
    );
    ctx.drawImage(
      imgCanvas,
      rightLowerSrcX,
      armSplitY,
      rightLowerSrcW,
      rightLowerH,
      (rightLowerSrcX - juggTorsoRightX) * scale,
      (armSplitY - shoulderSrcY) * scale,
      rightLowerSrcW * scale,
      rightLowerH * scale
    );
    const clawTipX = (sw * 0.81 - juggTorsoRightX) * scale;
    const clawTipY = (sh * 0.84 - shoulderSrcY) * scale;
    if (attackSwing > 0.15 || juggSpinActive) {
      drawFastGlow(ctx, clawTipX, clawTipY, radius * 0.5, '#ef4444', alphaOverride * 0.9);
      drawStarFlare(ctx, clawTipX, clawTipY, radius * 0.42, '#fecaca', alphaOverride * 0.85);
    }
    ctx.restore();

    // 7. Astro Juggernaut Energy Shield Dome (100 HP)
    if (shieldRatio > 0 && alphaOverride > 0.6) {
      const pulse = 0.85 + Math.sin(time * 7) * 0.15;
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.65 + shieldRatio * 0.32})`;
      ctx.lineWidth = 3.5;
      ctx.fillStyle = `rgba(56, 189, 248, ${0.1 + shieldRatio * 0.09 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 8. Stun Orbiting Stars (2s after Mega Dash)
    if (juggStunned && alphaOverride > 0.6) {
      const orbitY = oy - radius * 0.1;
      ctx.save();
      ctx.globalAlpha = alphaOverride;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, orbitY, radius * 0.62, radius * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let s = 0; s < 3; s++) {
        const sa = time * 6.5 + (s * Math.PI * 2) / 3;
        const sx = Math.cos(sa) * radius * 0.62;
        const sy = orbitY + Math.sin(sa) * radius * 0.18;
        drawStarFlare(ctx, sx, sy, radius * 0.24, '#facc15', alphaOverride);
      }
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  if (enemyId === 'watchman' && loaded) {
    const swordGlow = Math.max(0, Math.min(1, opts.doomSwordGlow ?? 0));
    const swordThrown = Boolean(opts.doomSwordThrown);
    const slashAnim = Math.max(0, Math.min(1, opts.doomSwordSlashAnim ?? 0));
    const slamProg = Math.max(0, Math.min(1, opts.doomSlamProgress ?? 0));
    const blasterAnim = Math.max(0, Math.min(1, opts.doomBlasterAnim ?? 0));
    const coreShotAnim = Math.max(0, Math.min(1, opts.doomCoreShotAnim ?? 0));
    const doomStunned = Boolean(opts.doomStunned);
    const doomRedPhase = Boolean(opts.doomRedPhase);

    const { width: sw, height: sh } = loaded;
    const imgCanvas = hitFlash > 0 ? loaded.flashCanvas : loaded.canvas;
    const targetH = radius * 2.58;
    const scale = targetH / sh;
    const drawH = targetH;

    // Exact pixel-verified anatomical ratios for Watch Man Of Doom (120x115 trimmed)
    const wmTorsoL = Math.round(sw * 0.342);
    const wmTorsoR = Math.round(sw * 0.625);
    const wmCenterX = Math.round(sw * 0.475);
    const wmNeckY = Math.round(sh * 0.258);
    const wmWaistY = Math.round(sh * 0.635);
    const ox = -wmCenterX * scale;
    const oy = -drawH / 2;

    if (alphaOverride > 0.55) {
      if (doomRedPhase) {
        drawFastGlow(ctx, 0, -radius * 0.1, radius * 1.65, '#ef4444', alphaOverride * (0.34 + Math.sin(time * 14) * 0.1));
      } else if (doomStunned) {
        drawFastGlow(ctx, 0, -radius * 0.1, radius * 1.48, '#38bdf8', alphaOverride * (0.36 + Math.sin(time * 18) * 0.12));
      } else {
        drawFastGlow(ctx, 0, -radius * 0.08, radius * 1.32, '#f97316', alphaOverride * 0.18);
      }
    }

    ctx.imageSmoothingEnabled = false;

    const breathe = 1 + Math.sin(time * 2.4) * 0.022;
    const breatheY = Math.sin(time * 2.4) * 2.2;
    const wingWave = doomStunned
      ? Math.sin(time * 18) * 0.08
      : doomRedPhase
        ? 0.16 + Math.sin(time * 9) * 0.06
        : Math.sin(time * 2.8) * 0.06;

    // 1. Rear Upper Shoulder Astro Claw-Wings (cleanly separated at empty cols 0.305 & 0.66)
    const leftWingEnd = Math.round(sw * 0.308);
    const rightWingStart = Math.round(sw * 0.658);
    const wingBotY = Math.round(sh * 0.295);

    ctx.save();
    ctx.translate(ox + wmTorsoL * scale, oy + wmNeckY * scale + breatheY * 0.5);
    ctx.rotate(-wingWave);
    ctx.drawImage(
      imgCanvas,
      0,
      0,
      leftWingEnd,
      wingBotY,
      -wmTorsoL * scale,
      -wmNeckY * scale,
      leftWingEnd * scale,
      wingBotY * scale
    );
    ctx.restore();

    ctx.save();
    ctx.translate(ox + wmTorsoR * scale, oy + wmNeckY * scale + breatheY * 0.5);
    ctx.rotate(wingWave);
    ctx.drawImage(
      imgCanvas,
      rightWingStart,
      0,
      sw - rightWingStart,
      wingBotY,
      (rightWingStart - wmTorsoR) * scale,
      -wmNeckY * scale,
      (sw - rightWingStart) * scale,
      wingBotY * scale
    );
    ctx.restore();

    // Subtle orange claw-wing tip glow
    if (alphaOverride > 0.6) {
      const wGlow = doomRedPhase ? 0.45 : 0.22 + Math.sin(time * 5) * 0.07;
      const wCol = doomRedPhase ? '#ef4444' : '#f97316';
      drawFastGlow(ctx, ox + sw * 0.12 * scale, oy + sh * 0.12 * scale, radius * 0.26, wCol, alphaOverride * wGlow);
      drawFastGlow(ctx, ox + sw * 0.88 * scale, oy + sh * 0.12 * scale, radius * 0.26, wCol, alphaOverride * wGlow);
    }

    // 2. Heavy Titan Legs
    const legH = sh - wmWaistY;
    const hipY = oy + wmWaistY * scale;
    const legSwing = doomStunned ? 0 : isMoving ? Math.sin(walkPhase) * 0.34 : 0;
    const legLiftL = isMoving && !doomStunned ? Math.max(0, Math.sin(walkPhase)) * 7 : 0;
    const legLiftR = isMoving && !doomStunned ? Math.max(0, -Math.sin(walkPhase)) * 7 : 0;

    const legLSrcX = wmTorsoL;
    const legLSrcW = Math.max(2, wmCenterX + 1 - legLSrcX);
    const legLPivotX = (wmTorsoL + wmCenterX) * 0.5;
    ctx.save();
    ctx.translate(ox + legLPivotX * scale, hipY - legLiftL);
    ctx.rotate(legSwing);
    ctx.drawImage(
      imgCanvas,
      legLSrcX,
      wmWaistY,
      legLSrcW,
      legH,
      (legLSrcX - legLPivotX) * scale,
      -2,
      legLSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    const legRSrcX = Math.max(0, wmCenterX - 1);
    const legRSrcEnd = Math.min(sw, wmTorsoR + 1);
    const legRSrcW = Math.max(2, legRSrcEnd - legRSrcX);
    const legRPivotX = (wmCenterX + wmTorsoR) * 0.5;
    ctx.save();
    ctx.translate(ox + legRPivotX * scale, hipY - legLiftR);
    ctx.rotate(-legSwing);
    ctx.drawImage(
      imgCanvas,
      legRSrcX,
      wmWaistY,
      legRSrcW,
      legH,
      (legRSrcX - legRPivotX) * scale,
      -2,
      legRSrcW * scale,
      legH * scale + 2
    );
    ctx.restore();

    // Compute Left Arm (Sword Arm) pose & grip coordinates
    const armTopY = Math.round(sh * 0.285);
    const shoulderSrcY = Math.round(sh * 0.33);
    const shoulderY = oy + shoulderSrcY * scale + breatheY * 0.45;
    const leftArmBotY = Math.round(sh * 0.67);
    const leftArmH = Math.max(2, leftArmBotY - armTopY);

    let leftArmAngle = isMoving ? Math.sin(walkPhase) * 0.28 : 0.06 + Math.sin(time * 2.1) * 0.04;
    let swordBladeAngle = 0.78 + Math.sin(time * 2.1) * 0.05; // menacing low forward-ready angle
    let swordInFront = false;

    if (doomStunned) {
      leftArmAngle = 0.25 + Math.sin(time * 16) * 0.08;
      swordBladeAngle = 1.45 + Math.sin(time * 16) * 0.1;
    } else if (slamProg > 0) {
      // Full 2-second slow overhead-to-floor heavy sweep!
      const easeDown = Math.pow(slamProg, 1.55);
      leftArmAngle = -2.35 + easeDown * 2.15;
      swordBladeAngle = -2.32 + easeDown * 2.94; // high behind head -> crashes to +0.62 at p=1.0
      swordInFront = true;
    } else if (slashAnim > 0) {
      const p = 1 - slashAnim; // 0 -> 1 through slash
      const cleave = Math.sin(Math.min(1, p * 1.15) * Math.PI);
      leftArmAngle = -1.6 + p * 2.2;
      swordBladeAngle = -1.75 + p * 2.85 - cleave * 0.15;
      swordInFront = true;
    } else if (swordThrown) {
      leftArmAngle = -1.12;
    } else if (doomRedPhase) {
      leftArmAngle = 0.42 + Math.sin(time * 8) * 0.05;
      swordBladeAngle = 1.15 + Math.sin(time * 8) * 0.05;
    } else if (lobbyAnim) {
      leftArmAngle = -0.22 + Math.sin(time * 2.6) * 0.09;
      swordBladeAngle = -0.35 + Math.sin(time * 2.6) * 0.12;
      swordInFront = true;
    }

    const leftPivX = ox + wmTorsoL * scale;
    const leftHandRelX = (sw * 0.255 - wmTorsoL) * scale;
    const leftHandRelY = (sh * 0.625 - shoulderSrcY) * scale;
    const cosL = Math.cos(leftArmAngle);
    const sinL = Math.sin(leftArmAngle);
    const swordGripX = leftPivX + leftHandRelX * cosL - leftHandRelY * sinL;
    const swordGripY = shoulderY + leftHandRelX * sinL + leftHandRelY * cosL;
    const swordLen = lobbyAnim ? radius * 1.72 : radius * 2.38;

    const renderSwordArm = () => {
      ctx.save();
      ctx.translate(leftPivX, shoulderY);
      ctx.rotate(leftArmAngle);
      ctx.drawImage(
        imgCanvas,
        0,
        armTopY,
        wmTorsoL,
        leftArmH,
        -wmTorsoL * scale,
        (armTopY - shoulderSrcY) * scale,
        wmTorsoL * scale,
        leftArmH * scale
      );
      ctx.restore();
    };

    // 3. Left Arm (drawn behind torso when idle; in front during big swing/slam)
    if (!swordInFront) {
      renderSwordArm();
      if (!swordThrown) {
        drawWatchmanSword(ctx, swordGripX, swordGripY, swordLen, swordBladeAngle, swordGlow, alphaOverride);
      }
    }

    // 4. Torso + Glowing Orange Astro Core + Broken Waist TV
    const torsoW = Math.max(2, wmTorsoR - wmTorsoL + 1);
    const torsoH = Math.max(2, wmWaistY - wmNeckY + 3);
    ctx.save();
    ctx.translate(0, oy + wmWaistY * scale);
    ctx.scale(1, breathe);
    ctx.drawImage(
      imgCanvas,
      wmTorsoL,
      wmNeckY,
      torsoW,
      torsoH,
      ox + wmTorsoL * scale,
      -torsoH * scale + 2,
      torsoW * scale,
      torsoH * scale
    );
    ctx.restore();

    // Glowing Orange Astro Core
    const coreLocalX = ox + sw * 0.491 * scale;
    const coreLocalY = oy + sh * 0.380 * scale + breatheY * 0.3;
    if (alphaOverride > 0.55) {
      const cPulse = 0.62 + Math.sin(time * 6.5) * 0.14 + coreShotAnim * 0.85;
      const cCol = doomStunned ? '#38bdf8' : doomRedPhase ? '#ef4444' : '#f97316';
      drawFastGlow(ctx, coreLocalX, coreLocalY, radius * (0.42 + coreShotAnim * 0.25), cCol, alphaOverride * Math.min(1, cPulse));
      if (coreShotAnim > 0.15) {
        drawStarFlare(ctx, coreLocalX, coreLocalY, radius * 0.46 * coreShotAnim, '#ffedd5', alphaOverride);
      }
    }

    // Subtle broken waist TV glitch flicker
    if (alphaOverride > 0.6 && Math.sin(time * 17) > 0.3) {
      ctx.save();
      ctx.globalAlpha = alphaOverride * 0.28;
      ctx.fillStyle = doomRedPhase ? '#ef4444' : Math.sin(time * 29) > 0 ? '#a855f7' : '#22c55e';
      ctx.fillRect(
        ox + sw * 0.42 * scale,
        oy + sh * 0.56 * scale,
        sw * 0.14 * scale,
        sh * 0.045 * scale
      );
      ctx.restore();
    }

    // 5. Head (cleanly isolated between empty cols 0.305..0.662)
    const headSrcX = Math.round(sw * 0.305);
    const headSrcEnd = Math.round(sw * 0.662);
    const headSrcW = Math.max(2, headSrcEnd - headSrcX);
    const headSrcH = wmNeckY;
    const headTilt =
      hitFlash > 0
        ? -0.14
        : doomStunned
          ? Math.sin(time * 18) * 0.12 + 0.1
          : slamProg > 0
            ? -0.14 * (1 - slamProg) + 0.18 * slamProg
            : Math.sin(time * 2.1) * 0.035;
    ctx.save();
    ctx.translate(0, oy + wmNeckY * scale + breatheY * 0.55);
    ctx.rotate(headTilt);
    ctx.drawImage(
      imgCanvas,
      headSrcX,
      0,
      headSrcW,
      headSrcH,
      ox + headSrcX * scale,
      -headSrcH * scale,
      headSrcW * scale,
      headSrcH * scale
    );
    // Faint broken ear-TV purple spark glow
    if (alphaOverride > 0.6) {
      const earPulse = 0.2 + Math.abs(Math.sin(time * 9.5)) * 0.22;
      drawFastGlow(
        ctx,
        ox + sw * 0.355 * scale,
        -headSrcH * 0.52 * scale,
        radius * 0.18,
        doomRedPhase ? '#ef4444' : '#a855f7',
        alphaOverride * earPulse
      );
    }
    ctx.restore();

    // 6. Right Arm (Astro Orange Blaster Arm)
    const rightSplitY = Math.round(sh * 0.62);
    const rightUpperH = Math.max(2, rightSplitY - armTopY);
    const rightLowerBotY = Math.round(sh * 0.77);
    const rightLowerH = Math.max(2, rightLowerBotY - rightSplitY);
    const rightUpperSrcX = wmTorsoR;
    const rightLowerSrcX = Math.min(sw - 2, wmTorsoR + 1);
    const blasterWave = blasterAnim > 0 ? Math.sin(blasterAnim * Math.PI) : 0;

    let rightArmAngle = isMoving ? -Math.sin(walkPhase) * 0.24 : -0.05 - Math.sin(time * 2.1) * 0.03;
    let rightThrust = 0;
    if (doomStunned) {
      rightArmAngle = -0.25 - Math.sin(time * 16) * 0.07;
    } else if (blasterAnim > 0) {
      rightArmAngle = -1.25 * blasterWave - 0.18;
      rightThrust = -10 * Math.max(0, blasterAnim - 0.35);
    } else if (slamProg > 0) {
      rightArmAngle = 0.28 + slamProg * 0.24;
    } else if (doomRedPhase) {
      rightArmAngle = -0.45 - Math.sin(time * 8) * 0.05;
    }

    ctx.save();
    ctx.translate(ox + wmTorsoR * scale + rightThrust, shoulderY);
    ctx.rotate(rightArmAngle);
    ctx.drawImage(
      imgCanvas,
      rightUpperSrcX,
      armTopY,
      sw - rightUpperSrcX,
      rightUpperH,
      0,
      (armTopY - shoulderSrcY) * scale,
      (sw - rightUpperSrcX) * scale,
      rightUpperH * scale
    );
    ctx.drawImage(
      imgCanvas,
      rightLowerSrcX,
      rightSplitY,
      sw - rightLowerSrcX,
      rightLowerH,
      (rightLowerSrcX - wmTorsoR) * scale,
      (rightSplitY - shoulderSrcY) * scale,
      (sw - rightLowerSrcX) * scale,
      rightLowerH * scale
    );
    const muzzleX = (sw * 0.73 - wmTorsoR) * scale;
    const muzzleY = (sh * 0.72 - shoulderSrcY) * scale;
    if (blasterAnim > 0.08 && alphaOverride > 0.55) {
      const mAmt = Math.max(0.45, blasterAnim);
      drawFastGlow(ctx, muzzleX, muzzleY, radius * 0.55 * mAmt, '#f97316', alphaOverride * 0.95);
      drawStarFlare(ctx, muzzleX, muzzleY, radius * 0.42 * mAmt, '#ffedd5', alphaOverride);
    } else if (alphaOverride > 0.6) {
      drawFastGlow(ctx, muzzleX, muzzleY - radius * 0.12, radius * 0.2, '#f97316', alphaOverride * 0.26);
    }
    ctx.restore();

    // 7. Draw Sword Arm & Giant Glowing Sword IN FRONT during swing/slam/lobby!
    if (swordInFront) {
      renderSwordArm();
      if (!swordThrown) {
        drawWatchmanSword(ctx, swordGripX, swordGripY, swordLen, swordBladeAngle, swordGlow, alphaOverride);
      }
    }

    // 8. Cyan Beam Stun electric arcs around boss
    if (doomStunned && alphaOverride > 0.55) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.18, time * 5, time * 5 + Math.PI * 1.6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.04, -time * 7, -time * 7 + Math.PI * 1.2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#334155';
  ctx.fillRect(-radius * 0.6, -radius * 0.6, radius * 1.2, radius * 1.2);
  ctx.restore();
}

const GMAN4_OLD_EMITTERS: ReadonlyArray<{ dx: number; dy: number; isCore?: boolean }> = [
  { dx: 0.0, dy: -0.234 },
  { dx: 0.304, dy: -0.248 },
  { dx: 0.028, dy: 0.062 },
  { dx: 0.356, dy: 0.03 },
  { dx: 0.248, dy: 0.194, isCore: true },
  { dx: 0.033, dy: 0.37 },
  { dx: 0.338, dy: 0.347 },
];

const GMAN4_REMODEL_EMITTERS: ReadonlyArray<{ dx: number; dy: number; isCore?: boolean }> = [
  { dx: -0.315, dy: -0.18 },
  { dx: -0.315, dy: -0.04 },
  { dx: -0.315, dy: 0.1 },
  { dx: 0.301, dy: -0.18 },
  { dx: 0.301, dy: -0.04 },
  { dx: 0.301, dy: 0.1 },
  { dx: -0.014, dy: -0.12, isCore: true },
];

export function getGman4Emitters(oldGt4Model = false): ReadonlyArray<{ dx: number; dy: number; isCore?: boolean }> {
  return oldGt4Model ? GMAN4_OLD_EMITTERS : GMAN4_REMODEL_EMITTERS;
}

function computeEnemyBaseTransform(
  enemyId: EnemyId,
  x: number,
  y: number,
  opts: SpriteRenderOptions
) {
  const {
    angle,
    time,
    walkPhase = 0,
    isMoving = false,
    hitFlash = 0,
    attackSwing = 0,
    chargeTelegraph = 0,
    isDashing = false,
  } = opts;
  const facingLeft = Math.cos(angle) < 0;
  const astroFall = opts.astroFallProgress ?? 0;
  const juggSpinActive = !!opts.juggSpinActive;
  const juggRamWindup = opts.juggRamWindup ?? 0;
  const hover =
    enemyId === 'gman4'
      ? Math.sin(time * 4.2) * (isMoving ? 5.5 : 3)
      : enemyId === 'astroufo'
        ? (isMoving ? Math.abs(Math.sin(walkPhase)) * 4.5 : Math.sin(time * 3.1) * 2.5) * (1 - astroFall)
        : isMoving
          ? Math.abs(Math.sin(walkPhase)) * 5
          : Math.sin(time * 2.8) * 1.5;

  let tilt = Math.sin(time * 2.5) * 0.025;
  if (astroFall > 0) tilt = astroFall * 1.38;
  else if (chargeTelegraph > 0) tilt = -0.18 * chargeTelegraph;
  else if (juggRamWindup > 0) tilt = -0.2 * juggRamWindup;
  else if (juggSpinActive) tilt = 0.14;
  else if (isDashing) tilt = 0.24;
  else if (attackSwing > 0) tilt = Math.sin(attackSwing * Math.PI) * 0.24;
  else if (hitFlash > 0) tilt = -0.15;
  else if (isMoving && enemyId !== 'gman4') tilt = enemyId === 'detainer' ? 0.14 : 0.05;

  return { facingLeft, originX: x, originY: y - hover + astroFall * 26, tilt };
}

interface Gman4AnimState {
  flyOffsetY: number;
  extraFlame: number;
  flyShakeX: number;
  podSpread: number;
  podBob: number;
  podLift: number;
  podShiftX: number;
  recoilX: number;
  chestBreathe: number;
  headBobY: number;
  headTilt: number;
  headThrustX: number;
  glint: number;
}

function computeGman4Anim(
  time: number,
  opts: {
    isMoving: boolean;
    hitFlash: number;
    castAnim: number;
    laserWindup: number;
    chargeTelegraph: number;
    isDashing: boolean;
    lobbyAnim: boolean;
  }
): Gman4AnimState {
  const { isMoving, hitFlash, castAnim, laserWindup, chargeTelegraph, isDashing, lobbyAnim } = opts;

  let flyOffsetY = 0;
  let extraFlame = 0;
  let flyShakeX = 0;
  let lobbyFlex = 0;
  let glint = 0;

  if (lobbyAnim) {
    const phase = (time + 1.6) % 7.4;
    if (phase >= 0.3 && phase < 1.4) {
      lobbyFlex = Math.sin(((phase - 0.3) / 1.1) * Math.PI);
      glint = lobbyFlex;
    } else if (phase >= 1.4 && phase < 2.0) {
      const prep = (phase - 1.4) / 0.6;
      extraFlame = prep * 18;
      flyShakeX = Math.sin(time * 48) * 1.8 * prep;
      lobbyFlex = 0.4 * (1 - prep);
    } else if (phase >= 2.0 && phase < 3.1) {
      const u = (phase - 2.0) / 0.7;
      flyOffsetY = -Math.pow(u, 2) * 105;
      extraFlame = 22;
    } else if (phase >= 3.1 && phase < 4.2) {
      const u = Math.max(0, (4.0 - phase) / 0.9);
      flyOffsetY = -Math.pow(u, 2) * 105;
      if (phase > 4.0) {
        flyOffsetY += Math.sin((phase - 4.0) * 18) * 4 * (1 - (phase - 4.0) / 0.2);
      }
      extraFlame = 16 * u;
    }
  }

  const castWave = castAnim > 0 ? Math.sin(castAnim * Math.PI) : 0;
  if (chargeTelegraph > 0) extraFlame += 14 * chargeTelegraph;
  if (castAnim > 0) extraFlame += 8 * castAnim;

  const podSpread =
    0.16 * laserWindup +
    0.14 * castWave +
    0.2 * lobbyFlex -
    0.24 * chargeTelegraph -
    (isDashing ? 0.3 : 0);
  const podBob = Math.sin(time * 3.8) * (isMoving ? 0.045 : 0.025);
  const podLift = -castWave * 3.2 - lobbyFlex * 4 + (isDashing ? 4 : 0);
  const podShiftX = castWave * 3 + laserWindup * 2.5 + lobbyFlex * 3.5;
  const recoilX = castAnim > 0 ? -Math.abs(Math.sin(time * 32)) * 3.2 * castAnim : 0;
  const chestBreathe = Math.sin(time * 3.4) * 0.026 + castWave * 0.045;
  const headBobY = Math.sin(time * 3.4) * 1.3;
  const headTilt =
    hitFlash > 0
      ? -0.22
      : isDashing
        ? 0.22
        : chargeTelegraph > 0
          ? 0.16 * chargeTelegraph
          : castAnim > 0
            ? -0.06 * castWave
            : Math.sin(time * 2.4) * 0.045;
  const headThrustX = isDashing ? 5.5 : chargeTelegraph > 0 ? -3 * chargeTelegraph : 0;

  return {
    flyOffsetY,
    extraFlame,
    flyShakeX,
    podSpread,
    podBob,
    podLift,
    podShiftX,
    recoilX,
    chestBreathe,
    headBobY,
    headTilt,
    headThrustX,
    glint,
  };
}

function getGman4LocalEmitters(
  drawW: number,
  drawH: number,
  oldGt4Model: boolean,
  gAnim: Gman4AnimState
): ReadonlyArray<{ lx: number; ly: number; isCore?: boolean }> {
  const baseEmitters = getGman4Emitters(oldGt4Model);
  if (oldGt4Model) {
    return baseEmitters.map((em) => ({
      lx: em.dx * drawW + gAnim.recoilX,
      ly: em.dy * drawH,
      isCore: em.isCore,
    }));
  }

  const leftPivX = (0.284 - 0.5) * drawW - gAnim.podShiftX;
  const rightPivX = (0.704 - 0.5) * drawW + gAnim.podShiftX;
  const pivY = (0.39 - 0.5) * drawH + gAnim.podLift;
  const leftAng = gAnim.podSpread + gAnim.podBob;
  const rightAng = -gAnim.podSpread - gAnim.podBob;

  return baseEmitters.map((em) => {
    const rawX = em.dx * drawW;
    const rawY = em.dy * drawH;
    if (em.isCore) {
      return {
        lx: rawX + gAnim.recoilX * 0.5,
        ly: rawY,
        isCore: true,
      };
    }
    const isLeftPod = em.dx < 0;
    const px = isLeftPod ? leftPivX : rightPivX;
    const ang = isLeftPod ? leftAng : rightAng;
    const rx = rawX - px;
    const ry = rawY - pivY;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return {
      lx: px + rx * c - ry * s,
      ly: pivY + rx * s + ry * c,
      isCore: false,
    };
  });
}

export function getGman4EmitterWorldPositions(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { x: number; y: number; isCore: boolean }[] {
  const { facingLeft, originX, originY, tilt } = computeEnemyBaseTransform('gman4', x, y, opts);
  const useOldGt4 = !!opts.oldGt4Model;
  const loaded = useOldGt4
    ? (getLoadedSprite('gman4_old') || getLoadedSprite('gman4'))
    : getLoadedSprite('gman4');
  const drawH = radius * 2.25;
  const drawW = loaded ? drawH * (loaded.width / loaded.height) : (useOldGt4 ? drawH * (123 / 105) : drawH * (88 / 118));
  const gAnim = computeGman4Anim(opts.time, {
    isMoving: opts.isMoving ?? false,
    hitFlash: opts.hitFlash ?? 0,
    castAnim: opts.castAnim ?? 0,
    laserWindup: opts.laserWindup ?? 0,
    chargeTelegraph: opts.chargeTelegraph ?? 0,
    isDashing: opts.isDashing ?? false,
    lobbyAnim: opts.lobbyAnim ?? false,
  });
  const emitters = getGman4LocalEmitters(drawW, drawH, useOldGt4, gAnim);
  return emitters.map((em) => ({
    ...toWorldPoint(originX, originY, facingLeft, tilt, em.lx, em.ly),
    isCore: !!em.isCore,
  }));
}

export function getScientistEmitterWorldPositions(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { acid: { x: number; y: number }; laser: { x: number; y: number } } {
  const { facingLeft, originX, originY, tilt } = computeEnemyBaseTransform('scientist', x, y, opts);
  const loaded = getLoadedSprite('scientist');
  const drawH = radius * 2.5;
  const drawW = loaded ? drawH * (loaded.width / loaded.height) : drawH * (126 / 122);
  const ox = -drawW / 2;
  const oy = -drawH / 2;
  return {
    acid: toWorldPoint(originX, originY, facingLeft, tilt, ox + drawW * 0.075, oy + drawH * 0.125),
    laser: toWorldPoint(originX, originY, facingLeft, tilt, ox + drawW * 0.917, oy + drawH * 0.202),
  };
}

export function getDetainerClawWorldPositions(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }] {
  const { facingLeft, originX, originY, tilt } = computeEnemyBaseTransform('detainer', x, y, opts);
  const loaded = getLoadedSprite('detainer');
  if (!loaded) {
    return [
      toWorldPoint(originX, originY, facingLeft, tilt, -radius * 0.7, radius * 0.55),
      toWorldPoint(originX, originY, facingLeft, tilt, radius * 0.4, radius * 0.55),
      toWorldPoint(originX, originY, facingLeft, tilt, radius * 0.85, -radius * 0.7),
    ];
  }
  const { width: sw, height: sh, bounds } = loaded;
  const targetH = radius * 2.55;
  const scale = targetH / sh;
  const drawH = targetH;
  const { neckY, torsoLeftX, torsoRightX, centerX } = bounds;
  const ox = -centerX * scale;
  const oy = -drawH / 2;

  const walkPhase = opts.walkPhase ?? 0;
  const isMoving = opts.isMoving ?? false;
  const attackSwing = opts.attackSwing ?? 0;
  const castAnim = opts.castAnim ?? 0;
  const detainerLaserActive = opts.detainerLaserActive ?? false;
  const swingWave = attackSwing > 0 ? Math.sin(attackSwing * Math.PI) : 0;
  const castWave = castAnim > 0 ? Math.sin(castAnim * Math.PI) : 0;

  const shoulderY = oy + (neckY + sh * 0.05) * scale;
  const leftArmAngle =
    attackSwing > 0
      ? 0.45 * swingWave
      : detainerLaserActive
        ? -1.05
        : isMoving
          ? Math.sin(walkPhase) * 0.35
          : Math.sin(opts.time * 3) * 0.05;

  const rightThrust = attackSwing > 0 ? 18 * swingWave : detainerLaserActive ? 6 : 0;
  const rightPivotAngle =
    attackSwing > 0
      ? -0.38 * swingWave
      : detainerLaserActive
        ? -0.18
        : castAnim > 0
          ? -0.12 * castWave
          : 0;

  const leftPivotX = ox + torsoLeftX * scale;
  const leftRelX = (sw * 0.106 - torsoLeftX) * scale;
  const leftRelY = oy + sh * 0.733 * scale - shoulderY;
  const cosL = Math.cos(leftArmAngle);
  const sinL = Math.sin(leftArmAngle);
  const leftClawX = leftPivotX + leftRelX * cosL - leftRelY * sinL;
  const leftClawY = shoulderY + leftRelX * sinL + leftRelY * cosL;

  const rightPivotX = ox + (torsoRightX - 1) * scale + rightThrust;
  const rightPivotY = oy + neckY * scale;
  const cosR = Math.cos(rightPivotAngle);
  const sinR = Math.sin(rightPivotAngle);
  const rHandRelX = (sw * 0.664 - (torsoRightX - 1)) * scale;
  const rHandRelY = (sh * 0.732 - neckY) * scale;
  const bClawRelX = (sw * 0.899 - (torsoRightX - 1)) * scale;
  const bClawRelY = (sh * 0.22 - neckY) * scale;

  return [
    toWorldPoint(originX, originY, facingLeft, tilt, leftClawX, leftClawY),
    toWorldPoint(
      originX,
      originY,
      facingLeft,
      tilt,
      rightPivotX + rHandRelX * cosR - rHandRelY * sinR,
      rightPivotY + rHandRelX * sinR + rHandRelY * cosR
    ),
    toWorldPoint(
      originX,
      originY,
      facingLeft,
      tilt,
      rightPivotX + bClawRelX * cosR - bClawRelY * sinR,
      rightPivotY + bClawRelX * sinR + bClawRelY * cosR
    ),
  ];
}

export function getAstroUfoEmitterWorldPositions(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { eyes: { x: number; y: number }; blaster: { x: number; y: number } } {
  const { facingLeft, originX, originY, tilt } = computeEnemyBaseTransform('astroufo', x, y, opts);
  const loaded = opts.astroBroken
    ? (getLoadedSprite('astroufo_broken') || getLoadedSprite('astroufo'))
    : getLoadedSprite('astroufo');
  if (!loaded) {
    return {
      eyes: toWorldPoint(originX, originY, facingLeft, tilt, 0, -radius * 0.65),
      blaster: toWorldPoint(originX, originY, facingLeft, tilt, radius * 0.65, radius * 0.35),
    };
  }
  const { width: sw, height: sh, bounds } = loaded;
  const targetH = radius * 2.52;
  const scale = targetH / sh;
  const oy = -targetH / 2;
  const ox = -bounds.centerX * scale;
  const eyes = toWorldPoint(originX, originY, facingLeft, tilt, 0, oy + sh * 0.21 * scale);

  const blasterAnim = opts.astroBlasterAnim ?? 0;
  const blasterWave = blasterAnim > 0 ? Math.sin(blasterAnim * Math.PI) : 0;
  const rightArmAngle = opts.isDashing
    ? 0.45
    : blasterAnim > 0
      ? -1.15 * blasterWave - 0.15
      : -0.08;
  const shoulderY = oy + (bounds.neckY + sh * 0.05) * scale;
  const pivX = ox + bounds.torsoRightX * scale;
  const muzzleRelX = (sw * 0.83 - bounds.torsoRightX) * scale;
  const muzzleRelY = (sh * 0.72 - (bounds.neckY + sh * 0.05)) * scale;
  const cosR = Math.cos(rightArmAngle);
  const sinR = Math.sin(rightArmAngle);
  const blaster = toWorldPoint(
    originX,
    originY,
    facingLeft,
    tilt,
    pivX + muzzleRelX * cosR - muzzleRelY * sinR,
    shoulderY + muzzleRelX * sinR + muzzleRelY * cosR
  );
  return { eyes, blaster };
}

export function getJuggernautEmitterWorldPositions(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { eyes: { x: number; y: number }; cannon: { x: number; y: number } } {
  const { facingLeft, originX, originY, tilt } = computeEnemyBaseTransform('astrojuggernaut', x, y, opts);
  const loaded = getLoadedSprite('astrojuggernaut');
  if (!loaded) {
    return {
      eyes: toWorldPoint(originX, originY, facingLeft, tilt, 0, -radius * 0.65),
      cannon: toWorldPoint(originX, originY, facingLeft, tilt, -radius * 0.65, radius * 0.35),
    };
  }
  const { width: sw, height: sh } = loaded;
  const targetH = radius * 2.55;
  const scale = targetH / sh;
  const oy = -targetH / 2;
  const juggTorsoLeftX = Math.round(sw * 0.354);
  const juggCenterX = Math.round(sw * 0.542);
  const ox = -juggCenterX * scale;
  const shoulderSrcY = Math.round(sh * 0.31);
  const eyes = toWorldPoint(originX, originY, facingLeft, tilt, 0, oy + sh * 0.20 * scale);

  const shotAnim = opts.juggMegaShotAnim ?? 0;
  const shotWave = shotAnim > 0 ? Math.sin(shotAnim * Math.PI) : 0;
  const leftArmAngle = opts.juggSpinActive
    ? 1.25
    : opts.isDashing
      ? 0.58
      : shotAnim > 0
        ? -1.18 * shotWave - 0.15
        : -0.06;
  const leftThrust = shotAnim > 0 ? -9 * Math.max(0, shotAnim - 0.3) : 0;
  const shoulderY = oy + shoulderSrcY * scale;
  const pivX = ox + juggTorsoLeftX * scale + leftThrust;
  const muzzleRelX = (sw * 0.25 - juggTorsoLeftX) * scale;
  const muzzleRelY = (sh * 0.82 - shoulderSrcY) * scale;
  const cosL = Math.cos(leftArmAngle);
  const sinL = Math.sin(leftArmAngle);
  const cannon = toWorldPoint(
    originX,
    originY,
    facingLeft,
    tilt,
    pivX + muzzleRelX * cosL - muzzleRelY * sinL,
    shoulderY + muzzleRelX * sinL + muzzleRelY * cosL
  );
  return { eyes, cannon };
}

function drawWatchmanSword(
  ctx: CanvasRenderingContext2D,
  gripX: number,
  gripY: number,
  targetLen: number,
  bladeAngle: number,
  glow: number,
  alpha = 1
) {
  const swordLoaded = getLoadedSprite('watchman_sword');
  ctx.save();
  ctx.translate(gripX, gripY);

  if (swordLoaded) {
    const sw = swordLoaded.width;
    const sh = swordLoaded.height;
    // Handle grip is in the TOP-RIGHT corner (0.84, 0.16); blade tip is at BOTTOM-LEFT (0.02, 0.98)
    const srcGripX = sw * 0.84;
    const srcGripY = sh * 0.16;
    const srcTipX = sw * 0.02;
    const srcTipY = sh * 0.98;
    const dx = srcTipX - srcGripX;
    const dy = srcTipY - srcGripY;
    const nativeLen = Math.max(10, Math.hypot(dx, dy));
    const nativeAngle = Math.atan2(dy, dx);
    const sScale = targetLen / nativeLen;

    // Additive fiery orange heat halo along the blade as glow smoothly rises 0 -> 1
    if (glow > 0.03) {
      ctx.save();
      ctx.rotate(bladeAngle);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#f97316';
      ctx.globalAlpha = alpha * glow * 0.48;
      ctx.lineWidth = targetLen * 0.22;
      ctx.beginPath();
      ctx.moveTo(targetLen * 0.24, 0);
      ctx.lineTo(targetLen * 0.96, 0);
      ctx.stroke();

      ctx.strokeStyle = '#fb923c';
      ctx.globalAlpha = alpha * glow * 0.72;
      ctx.lineWidth = targetLen * 0.1;
      ctx.beginPath();
      ctx.moveTo(targetLen * 0.26, 0);
      ctx.lineTo(targetLen * 0.98, 0);
      ctx.stroke();

      if (glow > 0.35) {
        ctx.strokeStyle = '#fef3c7';
        ctx.globalAlpha = alpha * (glow - 0.35) * 0.9;
        ctx.lineWidth = targetLen * 0.035;
        ctx.beginPath();
        ctx.moveTo(targetLen * 0.32, 0);
        ctx.lineTo(targetLen * 0.99, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.rotate(bladeAngle - nativeAngle);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      swordLoaded.canvas,
      -srcGripX * sScale,
      -srcGripY * sScale,
      sw * sScale,
      sh * sScale
    );

    if (glow > 0.01 && swordLoaded.orangeCanvas) {
      ctx.globalAlpha = alpha * Math.min(1, glow * 0.92);
      ctx.drawImage(
        swordLoaded.orangeCanvas,
        -srcGripX * sScale,
        -srcGripY * sScale,
        sw * sScale,
        sh * sScale
      );
      if (glow > 0.45) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * (glow - 0.45) * 0.65;
        ctx.drawImage(
          swordLoaded.orangeCanvas,
          -srcGripX * sScale,
          -srcGripY * sScale,
          sw * sScale,
          sh * sScale
        );
      }
    }
  } else {
    // Fallback metallic blade if sprite is still decoding
    ctx.rotate(bladeAngle);
    ctx.fillStyle = glow > 0.4 ? '#f97316' : '#475569';
    ctx.fillRect(0, -targetLen * 0.05, targetLen, targetLen * 0.1);
  }
  ctx.restore();
}

export function drawWatchmanSwordProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  glow: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);
  // Glowing molten vortex trail behind thrown sword
  drawFastGlow(ctx, 0, 0, length * 0.62, '#f97316', 0.45 + glow * 0.35);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, length * 0.46, time * 18, time * 18 + Math.PI * 1.15);
  ctx.stroke();
  ctx.restore();
  // Pivot around midpoint of blade so spinning looks balanced & terrifying
  const half = length * 0.48;
  drawWatchmanSword(ctx, -Math.cos(angle) * half, -Math.sin(angle) * half, length, angle, Math.max(0.75, glow), 1);
  ctx.restore();
}

export function drawDoomFloatingScreen(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  opts: {
    activeRed: boolean;
    hp: number;
    maxHp: number;
    hitFlash: number;
    time: number;
    vulnerable: boolean;
    appearScale?: number;
    unlit?: boolean;
  }
) {
  const { activeRed, hp, maxHp, hitFlash, time, vulnerable, appearScale = 1, unlit = false } = opts;
  const w = radius * 2.25;
  const h = radius * 1.55;
  const bob = Math.sin(time * (unlit ? 2.2 : 4.5) + x * 0.03) * (unlit ? 2.8 : 4);

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(appearScale, appearScale);

  // Outer aura glow
  if (activeRed && !unlit) {
    const pulse = 0.72 + Math.sin(time * 24 + x) * 0.22;
    drawFastGlow(ctx, 0, 0, radius * 2.4, '#ef4444', 0.75 * pulse);
  } else if (vulnerable && !unlit) {
    drawFastGlow(ctx, 0, 0, radius * 1.45, '#f97316', 0.32 + Math.sin(time * 9) * 0.1);
  }

  // Ground shadow (skip for elevated unlit diorama screens so no oval floats mid-air)
  if (!unlit) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.85, w * 0.42, radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rear Astro thruster pods flanking screen
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = activeRed ? '#ef4444' : vulnerable ? '#fb923c' : '#475569';
  ctx.lineWidth = 2;
  ctx.fillRect(-w / 2 - 9, -h * 0.28, 10, h * 0.56);
  ctx.strokeRect(-w / 2 - 9, -h * 0.28, 10, h * 0.56);
  ctx.fillRect(w / 2 - 1, -h * 0.28, 10, h * 0.56);
  ctx.strokeRect(w / 2 - 1, -h * 0.28, 10, h * 0.56);

  // Armored TV Chassis
  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#0f172a';
  ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : activeRed ? '#f87171' : vulnerable ? '#f59e0b' : '#334155';
  ctx.lineWidth = 3.5;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  // Inner Display Surface
  const pad = 7;
  const sw = w - pad * 2;
  const sh = h - pad * 2;
  if (hitFlash > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
  } else if (activeRed) {
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, sw * 0.65);
    grad.addColorStop(0, '#fecaca');
    grad.addColorStop(0.32, '#ef4444');
    grad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = grad;
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh);

    // Intense blinding scanlines & sinister TV eyes/static
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    for (let sy = -sh / 2; sy < sh / 2; sy += 6) {
      if (Math.sin(time * 40 + sy) > 0) {
        ctx.fillRect(-sw / 2, sy, sw, 2);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85 + Math.sin(time * 32) * 0.15;
    ctx.beginPath();
    ctx.ellipse(0, 0, sw * 0.14, sh * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (unlit) {
    // Intact powered-off dark matte TV display (does not glow)
    const offGrad = ctx.createLinearGradient(-sw / 2, -sh / 2, sw / 2, sh / 2);
    offGrad.addColorStop(0, '#111827');
    offGrad.addColorStop(0.5, '#070b14');
    offGrad.addColorStop(1, '#020617');
    ctx.fillStyle = offGrad;
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh);

    // Subtle unlit glass reflection stripe
    ctx.save();
    ctx.beginPath();
    ctx.rect(-sw / 2, -sh / 2, sw, sh);
    ctx.clip();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
    ctx.beginPath();
    ctx.moveTo(-sw * 0.36, -sh / 2);
    ctx.lineTo(-sw * 0.14, -sh / 2);
    ctx.lineTo(-sw * 0.44, sh / 2);
    ctx.lineTo(-sw * 0.62, sh / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Inner bezel trim
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-sw / 2 + 0.5, -sh / 2 + 0.5, sw - 1, sh - 1);
  } else {
    // Vulnerable dimmed crimson-static screen while Doom is stunned by cyan beam
    ctx.fillStyle = '#3b0a0a';
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    for (let sy = -sh / 2; sy < sh / 2; sy += 7) {
      const jitter = Math.sin(time * 28 + sy * 1.7 + x) * 6;
      ctx.fillRect(-sw / 2 + Math.max(0, jitter), sy, sw - Math.abs(jitter), 2.5);
    }
    // Pulsing target reticle ring when breakable
    if (vulnerable) {
      const rp = 0.65 + Math.sin(time * 12) * 0.35;
      ctx.strokeStyle = `rgba(251, 191, 36, ${rp})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(sw, sh) * 0.32, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Cracks as screen takes damage
  const dmgRatio = 1 - Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (dmgRatio > 0.2) {
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.2, -sh * 0.45);
    ctx.lineTo(-sw * 0.05, -sh * 0.05);
    ctx.lineTo(sw * 0.18, sh * 0.25);
    if (dmgRatio > 0.55) {
      ctx.moveTo(sw * 0.32, -sh * 0.35);
      ctx.lineTo(0, 0);
      ctx.lineTo(-sw * 0.35, sh * 0.38);
      ctx.moveTo(-sw * 0.05, -sh * 0.05);
      ctx.lineTo(-sw * 0.38, -sh * 0.12);
    }
    ctx.stroke();
  }

  // Floating HP Bar above screen when vulnerable (175 HP each)
  if (vulnerable && hp > 0) {
    const bw = Math.max(66, w * 0.92);
    const bh = 8;
    const by = -h / 2 - 18;
    const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.fillRect(-bw / 2 - 2, by - 2, bw + 4, bh + 4);
    ctx.fillStyle = pct > 0.45 ? '#ef4444' : '#facc15';
    ctx.fillRect(-bw / 2, by, bw * pct, bh);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-bw / 2 - 1, by - 1, bw + 2, bh + 2);
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#fef2f2';
    ctx.fillText(`${Math.ceil(hp)}/${maxHp}`, 0, by - 3);
  }

  ctx.restore();
}

export function getWatchmanEmitterWorldPositions(
  x: number,
  y: number,
  radius: number,
  opts: SpriteRenderOptions
): { core: { x: number; y: number }; blaster: { x: number; y: number }; swordHand: { x: number; y: number } } {
  const { facingLeft, originX, originY, tilt } = computeEnemyBaseTransform('watchman', x, y, opts);
  const loaded = getLoadedSprite('watchman');
  if (!loaded) {
    return {
      core: toWorldPoint(originX, originY, facingLeft, tilt, 0, -radius * 0.25),
      blaster: toWorldPoint(originX, originY, facingLeft, tilt, radius * 0.72, radius * 0.25),
      swordHand: toWorldPoint(originX, originY, facingLeft, tilt, -radius * 0.65, radius * 0.22),
    };
  }
  const { width: sw, height: sh } = loaded;
  const targetH = radius * 2.58;
  const scale = targetH / sh;
  const oy = -targetH / 2;
  const wmTorsoL = Math.round(sw * 0.342);
  const wmTorsoR = Math.round(sw * 0.625);
  const wmCenterX = Math.round(sw * 0.475);
  const ox = -wmCenterX * scale;
  const shoulderSrcY = Math.round(sh * 0.33);
  const shoulderY = oy + shoulderSrcY * scale;

  const core = toWorldPoint(
    originX,
    originY,
    facingLeft,
    tilt,
    ox + sw * 0.491 * scale,
    oy + sh * 0.380 * scale
  );

  const blasterAnim = opts.doomBlasterAnim ?? 0;
  const blasterWave = blasterAnim > 0 ? Math.sin(blasterAnim * Math.PI) : 0;
  const rightArmAngle = blasterAnim > 0 ? -1.25 * blasterWave - 0.18 : -0.05;
  const muzzleRelX = (sw * 0.73 - wmTorsoR) * scale;
  const muzzleRelY = (sh * 0.72 - shoulderSrcY) * scale;
  const cosR = Math.cos(rightArmAngle);
  const sinR = Math.sin(rightArmAngle);
  const blaster = toWorldPoint(
    originX,
    originY,
    facingLeft,
    tilt,
    ox + wmTorsoR * scale + muzzleRelX * cosR - muzzleRelY * sinR,
    shoulderY + muzzleRelX * sinR + muzzleRelY * cosR
  );

  const swordHand = toWorldPoint(
    originX,
    originY,
    facingLeft,
    tilt,
    ox + sw * 0.255 * scale,
    oy + sh * 0.625 * scale
  );

  return { core, blaster, swordHand };
}

export function drawPreviewSprite(
  canvas: HTMLCanvasElement,
  kind: 'char' | 'enemy',
  id: CharacterId | EnemyId,
  time = 0,
  oldGt4Model = false
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, h / 2);

  if (kind === 'char') {
    drawHeroSprite(ctx, id as CharacterId, 0, 2, w * 0.34, {
      angle: 0,
      time,
      shieldRatio: id === 'titan' ? 1 : 0,
      lobbyAnim: true,
    });
  } else {
    drawEnemySprite(ctx, id as EnemyId, 0, 2, w * 0.36, {
      angle: 0,
      time,
      lobbyAnim: true,
      oldGt4Model,
    });
  }
  ctx.restore();
}

function drawBrokenDoomScreenOnFloor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  tiltAngle: number,
  time: number,
  seed: number
) {
  const w = radius * 2.2;
  const h = radius * 1.48;
  ctx.save();
  ctx.translate(x, y);

  // Scorch mark & flat ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, h * 0.14, w * 0.68, h * 0.34, tiltAngle * 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Scattered shattered glass shards around wreckage
  ctx.fillStyle = 'rgba(100, 116, 139, 0.55)';
  for (let i = 0; i < 6; i++) {
    const a = seed * 1.7 + i * 1.12;
    const dx = Math.cos(a) * w * (0.48 + (i % 3) * 0.12);
    const dy = Math.sin(a) * h * 0.28 + h * 0.08;
    const sz = Math.max(2, radius * (0.1 + (i % 2) * 0.06));
    ctx.beginPath();
    ctx.moveTo(dx, dy - sz * 0.6);
    ctx.lineTo(dx + sz, dy + sz * 0.2);
    ctx.lineTo(dx - sz * 0.5, dy + sz * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Foreshortened perspective (lying flat/angled on the floor)
  ctx.scale(1, 0.56);
  ctx.rotate(tiltAngle);

  // Bent side thruster pods
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1.2, radius * 0.07);
  ctx.save();
  ctx.rotate(-0.18);
  ctx.fillRect(-w / 2 - radius * 0.24, -h * 0.22, radius * 0.26, h * 0.48);
  ctx.strokeRect(-w / 2 - radius * 0.24, -h * 0.22, radius * 0.26, h * 0.48);
  ctx.restore();
  ctx.save();
  ctx.rotate(0.24);
  ctx.fillRect(w / 2 - radius * 0.04, -h * 0.18, radius * 0.24, h * 0.44);
  ctx.strokeRect(w / 2 - radius * 0.04, -h * 0.18, radius * 0.24, h * 0.44);
  ctx.restore();

  // Cracked armored TV chassis with broken upper-right bite
  ctx.fillStyle = '#0b1120';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = Math.max(1.6, radius * 0.1);
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w * 0.16, -h / 2);
  ctx.lineTo(w * 0.24, -h * 0.22);
  ctx.lineTo(w * 0.4, -h * 0.32);
  ctx.lineTo(w / 2, -h * 0.08);
  ctx.lineTo(w / 2, h / 2);
  ctx.lineTo(-w * 0.22, h / 2);
  ctx.lineTo(-w * 0.34, h * 0.34);
  ctx.lineTo(-w / 2, h * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dead shattered inner screen surface
  const pad = Math.max(3, radius * 0.19);
  const sw = w - pad * 2;
  const sh = h - pad * 2;
  ctx.fillStyle = '#020617';
  ctx.fillRect(-sw / 2, -sh / 2, sw * 0.88, sh * 0.9);

  // Dark exposed cavity where glass broke out
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-sw * 0.12, -sh * 0.36);
  ctx.lineTo(sw * 0.34, -sh * 0.18);
  ctx.lineTo(sw * 0.2, sh * 0.28);
  ctx.lineTo(-sw * 0.22, sh * 0.12);
  ctx.closePath();
  ctx.fill();

  // Spiderweb glass crack lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.78)';
  ctx.lineWidth = Math.max(1, radius * 0.055);
  ctx.beginPath();
  ctx.moveTo(-sw * 0.46, -sh * 0.38);
  ctx.lineTo(-sw * 0.06, -sh * 0.02);
  ctx.lineTo(sw * 0.36, sh * 0.38);
  ctx.moveTo(sw * 0.26, -sh * 0.42);
  ctx.lineTo(-sw * 0.06, -sh * 0.02);
  ctx.lineTo(-sw * 0.42, sh * 0.32);
  ctx.moveTo(-sw * 0.06, -sh * 0.02);
  ctx.lineTo(sw * 0.42, -sh * 0.04);
  ctx.stroke();

  // Torn wires sticking out of the shattered screen
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = Math.max(1, radius * 0.048);
  ctx.beginPath();
  ctx.moveTo(sw * 0.1, -sh * 0.08);
  ctx.quadraticCurveTo(sw * 0.28, -sh * 0.36, sw * 0.42, -sh * 0.2);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(-sw * 0.08, sh * 0.06);
  ctx.quadraticCurveTo(-sw * 0.28, sh * 0.26, -sw * 0.36, sh * 0.44);
  ctx.stroke();

  // Subtle intermittent electrical short-circuit spark
  const sparkPhase = (time * 1.45 + seed * 1.37) % 2.4;
  if (sparkPhase < 0.18) {
    const sa = 1 - sparkPhase / 0.18;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = seed % 2 === 0 ? `rgba(56, 189, 248, ${sa})` : `rgba(251, 146, 60, ${sa})`;
    ctx.lineWidth = Math.max(1.2, radius * 0.07);
    const sx = seed % 2 === 0 ? sw * 0.18 : -sw * 0.14;
    const sy = -sh * 0.06;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + radius * 0.28, sy - radius * 0.32);
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - radius * 0.22, sy - radius * 0.26);
    ctx.stroke();
    ctx.fillStyle = `rgba(240, 249, 255, ${sa})`;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.8, radius * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawLobbyDiorama(
  canvas: HTMLCanvasElement,
  time: number,
  articulatedKnees = false
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;
  if (w <= 0 || h <= 0) return;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // Standoff layout: Left = Injured Titans aiming at Watch Man Of Doom; Right = Watch Man Of Doom (pinned by cyan beam)
  const titanR = Math.max(15, Math.min(h * 0.23, w * 0.102));
  const doomR = titanR * 1.34;
  const groundY = h > w * 1.05 ? h * 0.69 : h * 0.845;
  const titanY = groundY - titanR * 1.22;
  const doomY = groundY - doomR * 1.18;

  const camX = Math.max(titanR * 1.15, w * 0.145);
  const spkX = Math.max(camX + titanR * 1.65, w * 0.34);
  const doomX = Math.min(w - doomR * 1.18, Math.max(spkX + doomR * 2.15, w * 0.765));

  const centerX = w * 0.5;
  const stageW = Math.min(w * 0.49, (doomX - camX) * 0.5 + doomR * 1.45);
  const stageH = Math.max(12, Math.min(34, h * 0.068));

  // Dual-tone standoff floor spotlight (blue/red heroes left -> orange/cyan pinned Doom right)
  const floorGrad = ctx.createLinearGradient(centerX - stageW, groundY, centerX + stageW, groundY);
  floorGrad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
  floorGrad.addColorStop(0.36, 'rgba(239, 68, 68, 0.24)');
  floorGrad.addColorStop(0.68, 'rgba(56, 189, 248, 0.18)');
  floorGrad.addColorStop(1, 'rgba(249, 115, 22, 0.28)');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.ellipse(centerX, groundY + 6, stageW, stageH, 0, 0, Math.PI * 2);
  ctx.fill();

  const ringGrad = ctx.createLinearGradient(centerX - stageW, groundY, centerX + stageW, groundY);
  ringGrad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
  ringGrad.addColorStop(0.4, 'rgba(239, 68, 68, 0.36)');
  ringGrad.addColorStop(1, 'rgba(249, 115, 22, 0.44)');
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(centerX, groundY + 6, stageW * 0.94, stageH * 0.82, 0, 0, Math.PI * 2);
  ctx.stroke();

  const screenR = Math.max(11, doomR * 0.34);

  // 1 intact unlit screen hovering behind Watch Man Of Doom
  const intactX = Math.min(w - screenR * 1.32, doomX + doomR * 0.72);
  const intactY = Math.max(screenR * 0.95, doomY - doomR * 0.88);
  drawDoomFloatingScreen(ctx, intactX, intactY, screenR, {
    activeRed: false,
    hp: 175,
    maxHp: 175,
    hitFlash: 0,
    time,
    vulnerable: false,
    unlit: true,
  });

  // 2 broken screens lying on the floor behind Watch Man Of Doom (rear layer)
  const brokenBackRightX = Math.min(w - screenR * 1.15, doomX + doomR * 0.96);
  const brokenBackRightY = groundY - Math.max(2, stageH * 0.12);
  drawBrokenDoomScreenOnFloor(ctx, brokenBackRightX, brokenBackRightY, screenR * 0.95, 0.26, time, 1);

  const brokenBackLeftX = doomX - doomR * 0.72;
  const brokenBackLeftY = groundY + Math.max(1, stageH * 0.02);
  drawBrokenDoomScreenOnFloor(ctx, brokenBackLeftX, brokenBackLeftY, screenR * 0.9, -0.24, time, 2);

  // Watch Man Of Doom on the right, facing left toward the Titans, stunned by the cyan beam
  const doomOpts: SpriteRenderOptions = {
    angle: Math.PI,
    time,
    walkPhase: 0,
    isMoving: false,
    doomStunned: true,
    doomSwordGlow: 0.14 + Math.sin(time * 3.2) * 0.06,
    doomSwordThrown: false,
    doomRedPhase: false,
    lobbyAnim: true,
  };
  const doomEmitters = getWatchmanEmitterWorldPositions(doomX, doomY, doomR, doomOpts);
  drawEnemySprite(ctx, 'watchman', doomX, doomY, doomR, doomOpts);

  // 3rd broken screen lying near the floor just behind/beside Doom's right flank so all 3 are unmistakable
  const brokenFrontRearX = Math.min(w - screenR * 1.1, doomX + doomR * 0.56);
  const brokenFrontRearY = groundY + Math.max(9, stageH * 0.44);
  drawBrokenDoomScreenOnFloor(ctx, brokenFrontRearX, brokenFrontRearY, screenR * 0.94, -0.15, time, 3);

  // Subtle aiming poses & exact angles toward Watch Man Of Doom's torso/core
  const camAimAngle = Math.atan2(doomEmitters.core.y - (titanY - titanR * 0.1), doomEmitters.core.x - camX);
  const spkAimAngle = Math.atan2(doomEmitters.core.y - titanY, doomEmitters.core.x - spkX);

  const camOpts: SpriteRenderOptions = {
    angle: camAimAngle,
    time,
    attackKind: 'lasers',
    castAnim: 0.65,
    lobbyAnim: false,
    articulatedKnees,
  };
  const spkOpts: SpriteRenderOptions = {
    angle: spkAimAngle,
    time,
    attackKind: 'injured_speakerman_blasters',
    castAnim: 0.24,
    lobbyAnim: false,
    articulatedKnees,
  };

  // Faint tactical laser-sight lines showing both Titans actively aiming at Watch Man Of Doom
  const camOrigins = getHeroLaserWorldOrigins('injured_titan', camX, titanY, titanR, camOpts);
  const spkHands = getHeroHandWorldPositions('injured_speakerman', spkX, titanY, titanR, spkOpts);
  const sightPulse = 0.55 + 0.45 * Math.sin(time * 9);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -time * 28;
  ctx.lineWidth = Math.max(1.2, titanR * 0.04);

  ctx.strokeStyle = `rgba(56, 189, 248, ${0.22 + sightPulse * 0.14})`;
  for (const pt of camOrigins.slice(0, 2)) {
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(doomX - doomR * 0.15, doomY - doomR * 0.18);
    ctx.stroke();
  }

  ctx.strokeStyle = `rgba(248, 113, 113, ${0.24 + sightPulse * 0.14})`;
  for (const pt of spkHands.slice(0, 2)) {
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(doomX - doomR * 0.1, doomY + doomR * 0.04);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Small lock-on aim dots on Watch Man Of Doom
  ctx.fillStyle = `rgba(56, 189, 248, ${0.65 + sightPulse * 0.25})`;
  ctx.beginPath();
  ctx.arc(doomX - doomR * 0.15, doomY - doomR * 0.18, Math.max(2, titanR * 0.065), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(248, 113, 113, ${0.65 + sightPulse * 0.25})`;
  ctx.beginPath();
  ctx.arc(doomX - doomR * 0.1, doomY + doomR * 0.04, Math.max(2, titanR * 0.065), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Off-screen CYAN BEAM firing from the side directly into Watch Man Of Doom's chest core
  const beamOriginX = -28;
  const beamOriginY = Math.max(6, doomEmitters.core.y - Math.min(h * 0.34, doomR * 1.95));
  const beamPulse = Math.max(5.5, doomR * 0.165) + Math.sin(time * 28) * Math.max(1.1, doomR * 0.03);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';

  ctx.globalAlpha = 0.26;
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = beamPulse * 2.55;
  ctx.beginPath();
  ctx.moveTo(beamOriginX, beamOriginY);
  ctx.lineTo(doomEmitters.core.x, doomEmitters.core.y);
  ctx.stroke();

  ctx.globalAlpha = 0.86;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = beamPulse;
  ctx.beginPath();
  ctx.moveTo(beamOriginX, beamOriginY);
  ctx.lineTo(doomEmitters.core.x, doomEmitters.core.y);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#f0f9ff';
  ctx.lineWidth = beamPulse * 0.42;
  ctx.beginPath();
  ctx.moveTo(beamOriginX, beamOriginY);
  ctx.lineTo(doomEmitters.core.x, doomEmitters.core.y);
  ctx.stroke();

  // Impact flare right on Watch Man Of Doom's core
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(doomEmitters.core.x, doomEmitters.core.y, beamPulse * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(doomEmitters.core.x, doomEmitters.core.y, beamPulse * 0.62, 0, Math.PI * 2);
  ctx.fill();

  // Deterministic cyan sparks bursting around Doom's core
  for (let i = 0; i < 8; i++) {
    const cycle = (time * 2.4 + i * 0.31) % 1;
    const ang = i * 0.785 + Math.sin(time * 3 + i) * 0.25;
    const dist = beamPulse * 0.4 + cycle * doomR * 0.58;
    const sx = doomEmitters.core.x + Math.cos(ang) * dist;
    const sy = doomEmitters.core.y + Math.sin(ang) * dist;
    ctx.globalAlpha = (1 - cycle) * 0.9;
    ctx.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.2, (1 - cycle) * doomR * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Left side: 1. Injured Upgrade Titan Cameraman aiming at Watch Man Of Doom
  drawHeroSprite(ctx, 'injured_titan', camX, titanY, titanR, camOpts);

  // Left side: 2. Injured Overloaded Upgrade Titan Speaker Man aiming dual blasters at Watch Man Of Doom
  drawHeroSprite(ctx, 'injured_speakerman', spkX, titanY, titanR, spkOpts);

  // Soft charging muzzle glows on both Titans' aimed weapons
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of camOrigins.slice(0, 2)) {
    drawFastGlow(ctx, pt.x, pt.y, Math.max(7, titanR * 0.24), '#38bdf8', 0.45 + sightPulse * 0.2);
  }
  for (const pt of spkHands.slice(0, 2)) {
    drawFastGlow(ctx, pt.x, pt.y, Math.max(7, titanR * 0.24), '#ef4444', 0.48 + sightPulse * 0.2);
  }
  ctx.restore();

  ctx.restore();
}

export function drawClockShuriken(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  spinAngle: number,
  hpRatio: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);

  drawFastGlow(ctx, 0, 0, radius * 1.75, '#f59e0b', 0.52 + Math.sin(time * 20) * 0.14);

  // Spinning golden clock shuriken sprite (fallback to procedural star while loading)
  const shurikenSprite = getLoadedSprite('clockman_shuriken');
  ctx.save();
  ctx.rotate(spinAngle);
  if (shurikenSprite) {
    const drawSize = radius * 2.55;
    ctx.drawImage(
      shurikenSprite.canvas,
      -drawSize * 0.5,
      -drawSize * 0.5,
      drawSize,
      drawSize
    );
  } else {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;
    const spikes = 6;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? radius * 1.18 : radius * 0.48;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner clock core
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Compact HP bar above shuriken so players & enemies see its 35 HP
  const barW = 28;
  const barH = 4;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.fillRect(-barW / 2 - 1, -radius - 10, barW + 2, barH + 2);
  ctx.fillStyle = hpRatio > 0.4 ? '#fbbf24' : '#ef4444';
  ctx.fillRect(-barW / 2, -radius - 9, Math.max(1, barW * Math.max(0, Math.min(1, hpRatio))), barH);

  ctx.restore();
}

export function drawSandboxDummySprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  opts: { hitFlash?: number; time?: number; frozen?: boolean } = {}
) {
  const { hitFlash = 0, time = 0, frozen = false } = opts;
  const sprite = getLoadedSprite('sandbox_dummy');

  ctx.save();
  ctx.translate(x, y);

  // Subtle ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
  ctx.beginPath();
  ctx.ellipse(0, radius * 1.15, radius * 0.9, radius * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sprite) {
    const targetH = radius * 2.75;
    const scale = targetH / Math.max(1, sprite.height);
    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;
    const img = hitFlash > 0 ? sprite.flashCanvas : sprite.canvas;
    ctx.drawImage(img, -drawW * 0.5, -drawH * 0.52, drawW, drawH);
  } else {
    // Clean geometric fallback while image loads
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#b8bdc4';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.72, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-radius * 0.42, -radius * 0.32, radius * 0.84, radius * 0.86);
    ctx.strokeRect(-radius * 0.42, -radius * 0.32, radius * 0.84, radius * 0.86);
    ctx.fillRect(-radius * 0.82, -radius * 0.32, radius * 0.38, radius * 0.78);
    ctx.fillRect(radius * 0.44, -radius * 0.32, radius * 0.38, radius * 0.78);
    ctx.fillRect(-radius * 0.42, radius * 0.56, radius * 0.4, radius * 0.68);
    ctx.fillRect(radius * 0.02, radius * 0.56, radius * 0.4, radius * 0.68);
  }

  if (frozen) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65 + Math.sin(time * 8) * 0.15;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
