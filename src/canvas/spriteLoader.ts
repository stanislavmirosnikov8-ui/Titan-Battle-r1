import { CharacterId, EnemyId } from '../types/game';

export interface SpriteBounds {
  neckY: number;
  waistY: number;
  torsoLeftX: number;
  torsoRightX: number;
  centerX: number;
}

export interface LoadedSprite {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  redCanvas: HTMLCanvasElement;
  orangeCanvas?: HTMLCanvasElement;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  trimX: number;
  trimY: number;
  bounds: SpriteBounds;
}

export type SpriteKey =
  | CharacterId
  | EnemyId
  | 'gman4_old'
  | 'titan_battle'
  | 'titan_hammer'
  | 'astroufo_broken'
  | 'exec_coil'
  | 'exec_scythe_cross'
  | 'exec_scythe_blade'
  | 'speakerman_knife'
  | 'clockman_shuriken'
  | 'watchman_sword'
  | 'sandbox_dummy';

const SPRITE_URLS: Partial<Record<SpriteKey, string>> = {
  videotaper: './assets/aistudio/IMG_20261201_213351_489_6f940939.jpg',
  brute: './assets/aistudio/IMG_20261201_213352_272_ffb132d2.jpg',
  titan: './assets/aistudio/____________322_20261203094247_f58b6479.png',
  titan_battle: './assets/aistudio/____________322_20261203102207_aa9d92e4.png',
  titan_hammer: './assets/aistudio/____________322_20261203094315_83f74e9c.png',
  pcman: './assets/aistudio/____________298_20261202164816_3c069115.png',
  executioner: './assets/aistudio/5226559700260824303_e6e96c16.jpg',
  mafia: './assets/aistudio/____________333_20261206164710_8ddee131.png',
  exec_coil: './assets/aistudio/5224577654458099744_e5c1bb63.jpg',
  exec_scythe_cross: './assets/aistudio/5224577654458099742_90cd27e2.jpg',
  exec_scythe_blade: './assets/aistudio/5226559700260824304_8e5a3402.jpg',
  tvman: './assets/aistudio/5228927339637449076_227ef43c.jpg',
  speakerman: './assets/aistudio/____________317_20261204015507_dbcec288.png',
  speakerman_knife: './assets/aistudio/____________317_20261204020450_a3d6f331.png',
  gman4: './assets/aistudio/gt4_remodel_transparent.png',
  gman4_old: './assets/aistudio/____________316_20261201223208_afab1bde.png',
  scientist: './assets/aistudio/____________300_20261202092043_3ad5846c.png',
  skull: './assets/aistudio/____________293_20261202092106_2246b05c.png',
  detainer: './assets/aistudio/____________296_20261202115429_b9202f15.png',
  astroufo: './assets/aistudio/5226829454271782972_6ae58ca1.jpg',
  astroufo_broken: './assets/aistudio/5226559700260824279_516f8d38.jpg',
  astrojuggernaut: './assets/aistudio/photo_2026-12-04_11-43-22_eb44c0cc.jpg',
  injured_tvman: './assets/aistudio/photo_2026-12-04_11-43-26_58317622.jpg',
  clockman: './assets/aistudio/photo_2026-12-04_20-30-29_17338a66.jpg',
  clockman_shuriken: './assets/aistudio/photo_2026-12-04_20-30-25_0b25b9d4.jpg',
  injured_titan: './assets/aistudio/____________327_20261204234126_78babee8.png',
  injured_speakerman: './assets/aistudio/____________329_20261205143833_71703124.png',
  watchman: './assets/aistudio/photo_2026-12-06_14-05-20_63c93a85.jpg',
  watchman_sword: './assets/aistudio/photo_2026-12-06_14-05-24_4bb58cc1.jpg',
  sandbox_dummy: './assets/aistudio/photo_2026-12-04_21-57-24_c0850eab.jpg',
};

const BLACK_BG_KEYS = new Set<SpriteKey>([
  'astroufo',
  'astroufo_broken',
  'astrojuggernaut',
  'executioner',
  'exec_coil',
  'exec_scythe_cross',
  'exec_scythe_blade',
  'tvman',
  'injured_tvman',
  'clockman',
  'clockman_shuriken',
  'watchman',
  'watchman_sword',
  'sandbox_dummy',
]);

// Sprites on solid black backgrounds with luminous red additive glow & JPEG ringing
const BLACK_GLOW_KEYS = new Set<SpriteKey>([]);

const cache = new Map<string, LoadedSprite>();
const listeners = new Set<() => void>();
let startedLoading = false;

function notifyListeners() {
  for (const cb of listeners) {
    cb();
  }
}

function detectBounds(canvas: HTMLCanvasElement, neckAlphaThreshold = 20): SpriteBounds {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const fallback: SpriteBounds = {
    neckY: Math.round(h * 0.28),
    waistY: Math.round(h * 0.65),
    torsoLeftX: Math.round(w * 0.34),
    torsoRightX: Math.round(w * 0.66),
    centerX: Math.round(w * 0.5),
  };
  if (!ctx) return fallback;

  const data = ctx.getImageData(0, 0, w, h).data;

  const waistY = Math.round(h * 0.65);

  // Measure the lower-leg band (87%..96% height) where arms and side weapons/claws do not reach.
  // In all blocky sprites, the combined width of both legs aligns with the torso width and centers on the chest & head.
  const legYStart = Math.floor(h * 0.87);
  const legYEnd = Math.floor(h * 0.96);
  const legLefts: number[] = [];
  const legRights: number[] = [];

  for (let y = legYStart; y <= legYEnd; y++) {
    const spans: [number, number][] = [];
    let spanStart = -1;
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 60) {
        if (spanStart === -1) spanStart = x;
      } else if (spanStart !== -1) {
        spans.push([spanStart, x - 1]);
        spanStart = -1;
      }
    }
    if (spanStart !== -1) spans.push([spanStart, w - 1]);

    // Merge spans separated by small gaps (<= 7px, e.g. gap between left & right legs),
    // while ignoring far-separated side weapons (e.g. TV Man's sword separated by ~18px).
    const merged: [number, number][] = [];
    for (const sp of spans) {
      const prev = merged[merged.length - 1];
      if (prev && sp[0] - prev[1] <= 7) {
        prev[1] = sp[1];
      } else {
        merged.push([sp[0], sp[1]]);
      }
    }
    if (merged.length > 0) {
      let best = merged[0];
      let bestScore = -Infinity;
      const midTarget = w * 0.5;
      for (const sp of merged) {
        const spanW = sp[1] - sp[0];
        const centerDist = Math.abs((sp[0] + sp[1]) * 0.5 - midTarget);
        const score = spanW - centerDist * 1.4;
        if (score > bestScore) {
          bestScore = score;
          best = sp;
        }
      }
      if (best[1] > best[0]) {
        legLefts.push(best[0]);
        legRights.push(best[1]);
      }
    }
  }

  let torsoLeftX = fallback.torsoLeftX;
  let torsoRightX = fallback.torsoRightX;
  let centerX = fallback.centerX;

  if (legLefts.length > 0) {
    legLefts.sort((a, b) => a - b);
    legRights.sort((a, b) => a - b);
    torsoLeftX = legLefts[Math.floor(legLefts.length / 2)];
    torsoRightX = legRights[Math.floor(legRights.length / 2)];
    const legMid = (torsoLeftX + torsoRightX) / 2;
    const legSpan = Math.max(10, torsoRightX - torsoLeftX);

    // Snap centerX to the vertical divider seam between the two legs near legMid
    const searchL = Math.max(0, Math.floor(legMid - legSpan * 0.06));
    const searchR = Math.min(w - 1, Math.ceil(legMid + legSpan * 0.06));
    let bestSeamX = Math.round(legMid);
    let darkestScore = Infinity;

    for (let x = searchL; x <= searchR; x++) {
      let lumSum = 0;
      let samples = 0;
      for (let y = legYStart; y <= legYEnd; y += 2) {
        const p = (y * w + x) * 4;
        if (data[p + 3] > 60) {
          lumSum += data[p] + data[p + 1] + data[p + 2];
          samples++;
        }
      }
      if (samples > 0) {
        const avgLum = lumSum / samples;
        // Prefer columns close to legMid with dark seam pixels
        const distPenalty = Math.abs(x - legMid) * 4;
        const score = avgLum + distPenalty;
        if (score < darkestScore) {
          darkestScore = score;
          bestSeamX = x;
        }
      }
    }
    centerX = bestSeamX;
  }

  // Find neckY strictly within [torsoLeftX, torsoRightX] so raised shoulder weapons/cannons
  // outside the torso never bias neckY upward into the head.
  let bestNeckY = fallback.neckY;
  let minRowCount = Infinity;
  let minRowSum = 0;
  let minRowTies = 0;
  const yStart = Math.floor(h * 0.18);
  const yEnd = Math.floor(h * 0.38);
  const neckScanL = Math.max(0, torsoLeftX);
  const neckScanR = Math.min(w - 1, torsoRightX);

  for (let y = yStart; y <= yEnd; y++) {
    let count = 0;
    for (let x = neckScanL; x <= neckScanR; x++) {
      if (data[(y * w + x) * 4 + 3] > neckAlphaThreshold) count++;
    }
    if (count < minRowCount) {
      minRowCount = count;
      minRowSum = y;
      minRowTies = 1;
      bestNeckY = y;
    } else if (count === minRowCount) {
      minRowSum += y;
      minRowTies++;
      bestNeckY = Math.round(minRowSum / minRowTies);
    }
  }

  return {
    neckY: bestNeckY,
    waistY,
    torsoLeftX,
    torsoRightX,
    centerX,
  };
}

function buildTintCanvas(source: HTMLCanvasElement, fillStyle: string): HTMLCanvasElement {
  const tinted = document.createElement('canvas');
  tinted.width = source.width;
  tinted.height = source.height;
  const tctx = tinted.getContext('2d');
  if (tctx) {
    tctx.drawImage(source, 0, 0);
    tctx.globalCompositeOperation = 'source-atop';
    tctx.fillStyle = fillStyle;
    tctx.fillRect(0, 0, tinted.width, tinted.height);
    tctx.globalCompositeOperation = 'source-over';
  }
  return tinted;
}

function processImageToSprite(
  img: HTMLImageElement,
  bgMode: 'white' | 'black' | 'black_glow' | 'none',
  id?: SpriteKey
): LoadedSprite {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const raw = document.createElement('canvas');
  raw.width = w;
  raw.height = h;
  const ctx = raw.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      canvas: raw,
      flashCanvas: raw,
      redCanvas: raw,
      width: w,
      height: h,
      origWidth: w,
      origHeight: h,
      trimX: 0,
      trimY: 0,
      bounds: detectBounds(raw),
    };
  }

  ctx.drawImage(img, 0, 0);

  if (bgMode !== 'none') {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const isBgPixel = (idx: number) => {
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      if (bgMode === 'white') {
        return minC >= 225 && maxC - minC <= 26;
      }
      if (bgMode === 'black_glow') {
        return maxC <= 22;
      }
      return maxC <= 18;
    };

    const enqueue = (x: number, y: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      if (isBgPixel(idx)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueue(x, 0);
      enqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueue(0, y);
      enqueue(w - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      data[idx * 4 + 3] = 0;
      const x = idx % w;
      const y = (idx - x) / w;
      enqueue(x + 1, y);
      enqueue(x - 1, y);
      enqueue(x, y + 1);
      enqueue(x, y - 1);
    }

    if (bgMode === 'black_glow') {
      // Remove isolated tiny background compression specks so trim stays tight
      const compVisited = new Uint8Array(w * h);
      const compQueue = new Int32Array(w * h);
      for (let i = 0; i < w * h; i++) {
        if (data[i * 4 + 3] > 0 && !compVisited[i]) {
          let ch = 0;
          let ct = 0;
          compVisited[i] = 1;
          compQueue[ct++] = i;
          while (ch < ct) {
            const c = compQueue[ch++];
            const cx = c % w;
            const cy = (c - cx) / w;
            if (cx + 1 < w && !compVisited[c + 1] && data[(c + 1) * 4 + 3] > 0) {
              compVisited[c + 1] = 1;
              compQueue[ct++] = c + 1;
            }
            if (cx - 1 >= 0 && !compVisited[c - 1] && data[(c - 1) * 4 + 3] > 0) {
              compVisited[c - 1] = 1;
              compQueue[ct++] = c - 1;
            }
            if (cy + 1 < h && !compVisited[c + w] && data[(c + w) * 4 + 3] > 0) {
              compVisited[c + w] = 1;
              compQueue[ct++] = c + w;
            }
            if (cy - 1 >= 0 && !compVisited[c - w] && data[(c - w) * 4 + 3] > 0) {
              compVisited[c - w] = 1;
              compQueue[ct++] = c - w;
            }
          }
          if (ct <= 12) {
            for (let k = 0; k < ct; k++) {
              const c = compQueue[k];
              data[c * 4 + 3] = 0;
              visited[c] = 1;
            }
          }
        }
      }

      // Un-premultiply exterior-reachable pure-red additive glow pixels (leaves enclosed chest core opaque)
      const redVisited = new Uint8Array(w * h);
      const redQueue = new Int32Array(w * h);
      let rh = 0;
      let rt = 0;
      const isPureRedGlow = (idx: number) => {
        const p = idx * 4;
        const r = data[p];
        const mg = Math.max(data[p + 1], data[p + 2]);
        return r > mg * 2.0 + 10 && mg <= 44;
      };
      const tryRed = (nx: number, ny: number) => {
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
        const ni = ny * w + nx;
        if (!redVisited[ni] && data[ni * 4 + 3] > 0 && isPureRedGlow(ni)) {
          redVisited[ni] = 1;
          redQueue[rt++] = ni;
        }
      };
      for (let i = 0; i < w * h; i++) {
        if (data[i * 4 + 3] === 0) {
          const x = i % w;
          const y = (i - x) / w;
          tryRed(x + 1, y);
          tryRed(x - 1, y);
          tryRed(x, y + 1);
          tryRed(x, y - 1);
        }
      }
      while (rh < rt) {
        const idx = redQueue[rh++];
        const x = idx % w;
        const y = (idx - x) / w;
        tryRed(x + 1, y);
        tryRed(x - 1, y);
        tryRed(x, y + 1);
        tryRed(x, y - 1);
      }
      for (let k = 0; k < rt; k++) {
        const idx = redQueue[k];
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        if (r <= 20) {
          data[p + 3] = 0;
        } else {
          const t = Math.min(1, (r - 18) / 215);
          data[p] = 255;
          data[p + 1] = Math.min(255, Math.round(g * 0.45));
          data[p + 2] = Math.min(255, Math.round(b * 0.35));
          data[p + 3] = Math.round(Math.pow(t, 0.9) * 255);
        }
      }

      // Clean dark neutral anti-alias fringe sitting between transparent background and bright silver armor
      const fadeIdx: number[] = [];
      const fadeMax: number[] = [];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (data[idx * 4 + 3] === 0 || redVisited[idx]) continue;
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const mx = Math.max(r, g, b);
          const mn = Math.min(r, g, b);
          if (mx <= 65 && mx - mn <= 22) {
            const n0 = (idx - 1) * 4;
            const n1 = (idx + 1) * 4;
            const n2 = (idx - w) * 4;
            const n3 = (idx + w) * 4;
            const hasTrans =
              data[n0 + 3] <= 25 || data[n1 + 3] <= 25 || data[n2 + 3] <= 25 || data[n3 + 3] <= 25;
            const hasBright =
              (data[n0 + 3] > 200 && Math.max(data[n0], data[n0 + 1], data[n0 + 2]) >= 120) ||
              (data[n1 + 3] > 200 && Math.max(data[n1], data[n1 + 1], data[n1 + 2]) >= 120) ||
              (data[n2 + 3] > 200 && Math.max(data[n2], data[n2 + 1], data[n2 + 2]) >= 120) ||
              (data[n3 + 3] > 200 && Math.max(data[n3], data[n3 + 1], data[n3 + 2]) >= 120);
            if (hasTrans && hasBright) {
              fadeIdx.push(idx);
              fadeMax.push(mx);
            }
          }
        }
      }
      for (let k = 0; k < fadeIdx.length; k++) {
        const p = fadeIdx[k] * 4;
        const mx = fadeMax[k];
        if (mx <= 36) {
          data[p + 3] = 0;
        } else {
          data[p] = 168;
          data[p + 1] = 168;
          data[p + 2] = 168;
          data[p + 3] = Math.min(255, Math.round(((mx - 30) / 135) * 255));
        }
      }

      // Edge-preserving flat silver armor denoise to remove JPEG chroma & ringing blotches
      const srcCopy = new Uint8ClampedArray(data);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          const p = idx * 4;
          if (srcCopy[p + 3] !== 255 || redVisited[idx]) continue;
          const r = srcCopy[p];
          const g = srcCopy[p + 1];
          const b = srcCopy[p + 2];
          const mx = Math.max(r, g, b);
          const mn = Math.min(r, g, b);
          if (mn >= 136 && mx - mn <= 16) {
            const lum = (r + g + b) / 3;
            let sum = 0;
            let cnt = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const np = ((y + dy) * w + (x + dx)) * 4;
                if (srcCopy[np + 3] !== 255) continue;
                const nr = srcCopy[np];
                const ng = srcCopy[np + 1];
                const nb = srcCopy[np + 2];
                const nmx = Math.max(nr, ng, nb);
                const nmn = Math.min(nr, ng, nb);
                if (nmn >= 136 && nmx - nmn <= 18) {
                  const nlum = (nr + ng + nb) / 3;
                  if (Math.abs(nlum - lum) <= 22) {
                    sum += nlum;
                    cnt++;
                  }
                }
              }
            }
            const clean = cnt >= 4 ? Math.round(sum / cnt) : Math.round(lum);
            data[p] = clean;
            data[p + 1] = clean;
            data[p + 2] = clean;
          }
        }
      }
    } else {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (visited[idx]) continue;
          const p = idx * 4;
          if (data[p + 3] === 0) continue;
          const hasClearedNeighbor =
            visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
          if (hasClearedNeighbor) {
            const minC = Math.min(data[p], data[p + 1], data[p + 2]);
            const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
            if (bgMode === 'white' && minC >= 200 && maxC - minC <= 26) {
              data[p + 3] = Math.round(data[p + 3] * 0.35);
            } else if (bgMode === 'black' && maxC <= 30) {
              data[p + 3] = Math.round(data[p + 3] * 0.35);
            }
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  const trimmedData = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  const trimAlphaCutoff = bgMode === 'black_glow' ? 18 : 12;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = trimmedData[(y * w + x) * 4 + 3];
      if (a > trimAlphaCutoff) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      canvas: raw,
      flashCanvas: buildTintCanvas(raw, 'rgba(255, 255, 255, 0.78)'),
      redCanvas: buildTintCanvas(raw, 'rgba(220, 38, 38, 0.92)'),
      width: w,
      height: h,
      origWidth: w,
      origHeight: h,
      trimX: 0,
      trimY: 0,
      bounds: detectBounds(raw),
    };
  }

  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const trimmed = document.createElement('canvas');
  trimmed.width = tw;
  trimmed.height = th;
  const tctx = trimmed.getContext('2d');
  if (tctx) {
    tctx.drawImage(raw, minX, minY, tw, th, 0, 0, tw, th);
  }

  return {
    canvas: trimmed,
    flashCanvas: buildTintCanvas(trimmed, 'rgba(255, 255, 255, 0.78)'),
    redCanvas: buildTintCanvas(trimmed, 'rgba(220, 38, 38, 0.92)'),
    orangeCanvas: id === 'watchman_sword' ? buildTintCanvas(trimmed, 'rgba(255, 115, 0, 0.96)') : undefined,
    width: tw,
    height: th,
    origWidth: w,
    origHeight: h,
    trimX: minX,
    trimY: minY,
    bounds: detectBounds(
      trimmed,
      bgMode === 'black_glow' || id === 'injured_speakerman' ? 140 : 20
    ),
  };
}

const SPRITE_FALLBACKS: Partial<Record<SpriteKey, SpriteKey[]>> = {
  injured_titan: ['titan_battle', 'titan'],
  titan_battle: ['titan'],
  injured_tvman: ['tvman'],
  gman4_old: ['gman4'],
  astroufo_broken: ['astroufo'],
};

const MAX_CONCURRENT_LOADS = 6;
const RETRY_DELAYS_MS = [700, 1800, 3500];
const RECOVERY_COOLDOWN_MS = 60_000;

const inFlight = new Set<SpriteKey>();
const failedAt = new Map<SpriteKey, number>();
const hadFailed = new Set<SpriteKey>();
const pendingQueue: SpriteKey[] = [];
const queuedSet = new Set<SpriteKey>();
let activeLoads = 0;
let onlineListenerBound = false;

function buildCandidateUrl(baseUrl: string, attempt: number): string {
  if (attempt === 0) return baseUrl;
  const altUrl =
    attempt === 1 && baseUrl.startsWith('./')
      ? `/${baseUrl.slice(2)}`
      : baseUrl;
  const sep = altUrl.includes('?') ? '&' : '?';
  return `${altUrl}${sep}r=${attempt}`;
}

function enqueueSpriteLoad(id: SpriteKey) {
  if (cache.has(id) || inFlight.has(id) || queuedSet.has(id)) return;
  if (!SPRITE_URLS[id]) return;
  queuedSet.add(id);
  pendingQueue.push(id);
  drainLoadQueue();
}

function startSpriteAttempt(id: SpriteKey, attempt: number) {
  const baseUrl = SPRITE_URLS[id];
  if (!baseUrl || cache.has(id)) return;

  inFlight.add(id);
  activeLoads++;

  const img = new Image();
  img.decoding = 'async';

  const finishSlot = () => {
    activeLoads = Math.max(0, activeLoads - 1);
    drainLoadQueue();
  };

  img.onload = () => {
    inFlight.delete(id);
    if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
      try {
        const isJpg =
          baseUrl.toLowerCase().endsWith('.jpg') || baseUrl.toLowerCase().endsWith('.jpeg');
        const bgMode = BLACK_GLOW_KEYS.has(id)
          ? 'black_glow'
          : BLACK_BG_KEYS.has(id)
            ? 'black'
            : isJpg
              ? 'white'
              : 'none';
        cache.set(id, processImageToSprite(img, bgMode, id));
        failedAt.delete(id);
        hadFailed.delete(id);
        notifyListeners();
        finishSlot();
        return;
      } catch {
        // Fall through to retry/failure handling
      }
    }
    handleSpriteFailure(id, attempt);
    finishSlot();
  };

  img.onerror = () => {
    inFlight.delete(id);
    handleSpriteFailure(id, attempt);
    finishSlot();
  };

  img.src = buildCandidateUrl(baseUrl, attempt);
}

function handleSpriteFailure(id: SpriteKey, attempt: number) {
  if (attempt < RETRY_DELAYS_MS.length) {
    const delay = RETRY_DELAYS_MS[attempt];
    window.setTimeout(() => {
      if (!cache.has(id) && !inFlight.has(id)) {
        startSpriteAttempt(id, attempt + 1);
      }
    }, delay);
  } else {
    failedAt.set(id, Date.now());
    hadFailed.add(id);
    notifyListeners();
  }
}

function drainLoadQueue() {
  while (activeLoads < MAX_CONCURRENT_LOADS && pendingQueue.length > 0) {
    const nextId = pendingQueue.shift();
    if (!nextId) break;
    queuedSet.delete(nextId);
    if (cache.has(nextId) || inFlight.has(nextId)) continue;
    startSpriteAttempt(nextId, 0);
  }
}

export function ensureSpritesLoaded() {
  if (typeof window === 'undefined') return;
  if (!onlineListenerBound) {
    onlineListenerBound = true;
    window.addEventListener('online', () => {
      for (const id of Array.from(failedAt.keys())) {
        failedAt.delete(id);
        enqueueSpriteLoad(id);
      }
    });
  }
  if (startedLoading) return;
  startedLoading = true;

  (Object.keys(SPRITE_URLS) as SpriteKey[]).forEach((id) => {
    enqueueSpriteLoad(id);
  });
}

export function getLoadedSprite(id: SpriteKey): LoadedSprite | undefined {
  ensureSpritesLoaded();
  const exact = cache.get(id);
  if (exact) return exact;

  // Retry failed sprites lazily after cooldown in case a temporary proxy hiccup resolved
  const lastFail = failedAt.get(id);
  if (lastFail !== undefined && typeof window !== 'undefined' && Date.now() - lastFail >= RECOVERY_COOLDOWN_MS) {
    failedAt.delete(id);
    enqueueSpriteLoad(id);
  }

  if (hadFailed.has(id)) {
    const fallbacks = SPRITE_FALLBACKS[id];
    if (fallbacks) {
      for (const fb of fallbacks) {
        const fbSprite = cache.get(fb);
        if (fbSprite) return fbSprite;
      }
    }
  }
  return undefined;
}

export function isSpriteUsingFallback(id: SpriteKey): boolean {
  return !cache.has(id) && hadFailed.has(id);
}

export function subscribeSpritesLoaded(cb: () => void): () => void {
  listeners.add(cb);
  ensureSpritesLoaded();
  return () => {
    listeners.delete(cb);
  };
}
