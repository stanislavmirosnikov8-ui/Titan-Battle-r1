import React, { useEffect, useState } from 'react';

interface FpsCounterProps {
  phase: string;
  forceLandscape: boolean;
  maxFps?: number;
  getEngineFps?: () => number | null;
}

export const FpsCounter: React.FC<FpsCounterProps> = ({
  phase,
  forceLandscape,
  maxFps = 0,
  getEngineFps,
}) => {
  const [fps, setFps] = useState(60);

  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frameCount++;
      const elapsed = now - lastTime;
      if (elapsed >= 400) {
        const engineFps = phase === 'PLAYING' ? getEngineFps?.() ?? null : null;
        setFps(engineFps ?? Math.round((frameCount * 1000) / elapsed));
        frameCount = 0;
        lastTime = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, getEngineFps]);

  const goodThreshold = maxFps > 0 ? Math.min(50, Math.round(maxFps * 0.85)) : 50;
  const warnThreshold = maxFps > 0 ? Math.min(30, Math.round(maxFps * 0.6)) : 30;

  const fpsColor =
    fps >= goodThreshold
      ? 'text-emerald-400'
      : fps >= warnThreshold
        ? 'text-amber-400'
        : 'text-rose-400';

  const dotColor =
    fps >= goodThreshold
      ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
      : fps >= warnThreshold
        ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]'
        : 'bg-rose-400 shadow-[0_0_6px_#f87171]';

  const posClass =
    phase === 'PLAYING'
      ? forceLandscape
        ? 'top-10 left-2'
        : 'top-13 left-1.5 sm:top-16 sm:left-3'
      : 'top-2 left-2 sm:top-3 sm:left-3';

  return (
    <div
      className={`fixed ${posClass} z-30 pointer-events-none select-none flex items-center gap-1.5 px-2 py-0.5 bg-slate-950/85 border border-slate-700/80 clip-chamfer-sm backdrop-blur-xs shadow-[2px_2px_0px_#020617]`}
      title={
        maxFps > 0
          ? `Текущая частота кадров (лимит: ${maxFps} FPS)`
          : 'Текущая частота кадров (без лимита)'
      }
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor} transition-colors duration-200`} />
      <span className="font-display text-[9px] text-slate-400 tracking-wider">FPS</span>
      <span className={`font-mono font-extrabold text-[10px] sm:text-xs ${fpsColor} transition-colors duration-200`}>
        {fps}
      </span>
      {maxFps > 0 && (
        <span className="font-mono text-[9px] text-slate-500 font-bold">/{maxFps}</span>
      )}
    </div>
  );
};
