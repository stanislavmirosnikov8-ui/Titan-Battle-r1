import React from 'react';
import { CHARACTERS, ENEMY_LIST } from '../data/roster';
import { CharacterId } from '../types/game';
import { SANDBOX_COMMAND_DOCS } from '../utils/sandboxCommands';

interface SandboxCommandsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCommand?: (cmd: string) => void;
}

const ALL_CHARACTER_IDS: CharacterId[] = [
  'videotaper',
  'brute',
  'titan',
  'injured_titan',
  'pcman',
  'executioner',
  'mafia',
  'tvman',
  'injured_tvman',
  'speakerman',
  'injured_speakerman',
  'clockman',
];

export const SandboxCommandsModal: React.FC<SandboxCommandsModalProps> = ({
  isOpen,
  onClose,
  onSelectCommand,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="relative w-full max-w-xl max-h-[88vh] overflow-y-auto bg-slate-900 border-2 border-cyan-400 clip-chamfer p-4 sm:p-5 text-left shadow-[8px_8px_0px_#020617]">
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-45" />
        <div className="relative z-10 space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-700 pb-2.5">
            <div>
              <h2 className="font-display text-base sm:text-lg font-black text-cyan-300 uppercase tracking-wide">
                📜 КОМАНДЫ SANDBOX
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Кавычки необязательны · в песочнице можно открыть ввод кнопкой <span className="text-cyan-300 font-mono">CMD</span> или клавишей <span className="text-cyan-300 font-mono">/</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="arcade-btn px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>

          <div className="space-y-2">
            {SANDBOX_COMMAND_DOCS.map((doc) => (
              <div
                key={doc.syntax}
                className={`bg-slate-950/90 border ${doc.colorClass} p-2.5 clip-chamfer-sm`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <code className="font-mono text-xs sm:text-sm font-black">{doc.syntax}</code>
                  {onSelectCommand ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCommand(doc.example);
                        onClose();
                      }}
                      className="px-2 py-0.5 bg-cyan-950 hover:bg-cyan-900 border border-cyan-400/60 text-cyan-200 font-mono text-[10px] cursor-pointer"
                    >
                      Вставить: {doc.example}
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] text-slate-400">
                      Напр.: {doc.example}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-snug">{doc.description}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="bg-slate-950/85 border border-slate-700 p-2.5 clip-chamfer-sm">
              <div className="font-display text-[11px] text-teal-300 uppercase mb-1.5">
                Персонажи (/game, /dummy)
              </div>
              <div className="space-y-1 text-[11px]">
                {ALL_CHARACTER_IDS.map((id) => {
                  const hero = CHARACTERS[id];
                  return (
                    <div key={id} className="flex items-center justify-between gap-2">
                      <span className="text-slate-200 truncate">{hero.name}</span>
                      <span className="font-mono text-[10px] text-amber-300 shrink-0">{id}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-950/85 border border-slate-700 p-2.5 clip-chamfer-sm">
              <div className="font-display text-[11px] text-rose-300 uppercase mb-1.5">
                Враги (/spawn)
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1">
                  <span className="text-slate-100 font-bold">Dummy (1000 HP)</span>
                  <span className="font-mono text-[10px] text-cyan-300 shrink-0">dummy</span>
                </div>
                {ENEMY_LIST.map((enemy) => (
                  <div key={enemy.id} className="flex items-center justify-between gap-2">
                    <span className="text-slate-200 truncate">{enemy.name}</span>
                    <span className="font-mono text-[10px] text-rose-300 shrink-0">{enemy.id}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="arcade-btn px-5 py-1.5 bg-cyan-400 hover:bg-cyan-300 border border-cyan-200 text-slate-950 font-display text-xs font-black uppercase cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
