import React, { useEffect, useRef, useState } from 'react';

interface SandboxConsoleProps {
  isOpen: boolean;
  forceLandscape: boolean;
  timeStopped: boolean;
  draftCommand: string;
  onDraftChange: (value: string) => void;
  onToggleOpen: () => void;
  onClose: () => void;
  onOpenHelp: () => void;
  onRunCommand: (raw: string) => { ok: boolean; message: string };
}

export const SandboxConsole: React.FC<SandboxConsoleProps> = ({
  isOpen,
  forceLandscape,
  timeStopped,
  draftCommand,
  onDraftChange,
  onToggleOpen,
  onClose,
  onOpenHelp,
  onRunCommand,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isOpen) {
      const id = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(id);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showFeedback = (res: { ok: boolean; message: string }) => {
    setFeedback(res);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 3200);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = draftCommand.trim();
    if (!raw) return;
    const res = onRunCommand(raw);
    showFeedback(res);
    setHistory((prev) => [raw, ...prev.filter((item) => item !== raw)].slice(0, 20));
    setHistoryIdx(-1);
    if (res.ok) {
      onDraftChange('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowUp' && history.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(nextIdx);
      onDraftChange(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        onDraftChange('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        onDraftChange(history[nextIdx]);
      }
    }
  };

  const topOffset = forceLandscape ? 'top-8' : 'top-11 sm:top-14';

  return (
    <div className={`fixed ${topOffset} right-2 sm:right-3 z-30 flex flex-col items-end gap-1.5 pointer-events-none max-w-[94vw]`}>
      {/* Compact command toggle button */}
      <div className="pointer-events-auto flex items-center gap-1">
        {timeStopped && (
          <div className="px-2 py-0.5 bg-slate-900/90 border border-slate-300 text-slate-100 font-mono text-[10px] font-bold clip-chamfer-sm shadow-[2px_2px_0px_#020617]">
            ⏳ TIME STOP
          </div>
        )}
        <button
          type="button"
          onClick={onOpenHelp}
          className="arcade-btn px-1.5 py-1 bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/70 text-cyan-200 font-mono text-[10px] sm:text-xs font-black cursor-pointer shadow-[2px_2px_0px_#020617]"
          title="Список команд Sandbox"
        >
          ?
        </button>
        <button
          type="button"
          onClick={onToggleOpen}
          className={`arcade-btn px-2 py-1 border font-mono text-[10px] sm:text-xs font-black cursor-pointer shadow-[2px_2px_0px_#020617] flex items-center gap-1 ${
            isOpen
              ? 'bg-cyan-400 border-cyan-200 text-slate-950'
              : 'bg-slate-950/90 hover:bg-slate-800 border-cyan-400 text-cyan-300'
          }`}
          title="Ввести команду (клавиша /)"
        >
          <span>&gt;_</span>
          <span>CMD</span>
        </button>
      </div>

      {/* Expandable compact command bar */}
      {isOpen && (
        <form
          onSubmit={handleSubmit}
          onMouseDown={(e) => e.stopPropagation()}
          className="pointer-events-auto w-[min(92vw,340px)] bg-slate-950/95 border-2 border-cyan-400 clip-chamfer-sm p-2 shadow-[4px_4px_0px_#020617] space-y-1.5"
        >
          <div className="flex items-center gap-1">
            <input
              ref={inputRef}
              type="text"
              value={draftCommand}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='/spawn dummy · /game clockman'
              className="flex-1 min-w-0 bg-slate-900 border border-slate-700 focus:border-cyan-400 text-white font-mono text-xs px-2 py-1.5 outline-none"
            />
            <button
              type="submit"
              className="arcade-btn px-2.5 py-1.5 bg-cyan-400 hover:bg-cyan-300 border border-cyan-200 text-slate-950 font-display text-[10px] font-black uppercase cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              '/spawn dummy',
              timeStopped ? '/time restore' : '/time stop',
              '/heal',
              '/clear',
            ].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => {
                  const res = onRunCommand(quick);
                  showFeedback(res);
                }}
                className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-cyan-200 font-mono text-[10px] cursor-pointer"
              >
                {quick}
              </button>
            ))}
          </div>
        </form>
      )}

      {/* Command result feedback */}
      {feedback && (
        <div
          className={`pointer-events-none px-2.5 py-1 border font-mono text-[10px] sm:text-xs font-bold clip-chamfer-sm shadow-[2px_2px_0px_#020617] max-w-[min(92vw,340px)] text-right ${
            feedback.ok
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
              : 'bg-rose-950/95 border-rose-400 text-rose-200'
          }`}
        >
          {feedback.message}
        </div>
      )}
    </div>
  );
};
