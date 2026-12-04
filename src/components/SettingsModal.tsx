import React, { useState, useEffect } from 'react';
import { exportProgressCode } from '../utils/userProfile';

interface SettingsModalProps {
  isOpen: boolean;
  muted: boolean;
  articulatedKnees: boolean;
  oldGt4Model: boolean;
  showFps: boolean;
  maxFps: number;
  autoAim: boolean;
  clockmanSkipFar: boolean;
  currentNickname: string;
  userId: string;
  isTelegram: boolean;
  cloudAvailable?: boolean;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleArticulatedKnees: () => void;
  onToggleOldGt4Model: () => void;
  onToggleShowFps: () => void;
  onChangeMaxFps: (fps: number) => void;
  onToggleAutoAim: () => void;
  onToggleClockmanSkipFar: () => void;
  onSaveNickname: (nickname: string) => void;
  onImportProgressCode: (code: string) => Promise<boolean>;
}

const FPS_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 30, label: '30' },
  { value: 60, label: '60' },
  { value: 120, label: '120' },
  { value: 220, label: '220' },
  { value: 0, label: 'АВТО' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  muted,
  articulatedKnees,
  oldGt4Model,
  showFps,
  maxFps,
  autoAim,
  clockmanSkipFar,
  currentNickname,
  userId,
  isTelegram,
  cloudAvailable = false,
  onClose,
  onToggleMute,
  onToggleArticulatedKnees,
  onToggleOldGt4Model,
  onToggleShowFps,
  onChangeMaxFps,
  onToggleAutoAim,
  onToggleClockmanSkipFar,
  onSaveNickname,
  onImportProgressCode,
}) => {
  const [nickInput, setNickInput] = useState(currentNickname);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'err'>('idle');

  useEffect(() => {
    setNickInput(currentNickname);
    setSavedSuccess(false);
    setCopiedCode(false);
    setImportCode('');
    setImportStatus('idle');
  }, [currentNickname, isOpen]);

  if (!isOpen) return null;

  const handleSaveNick = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onSaveNickname(nickInput.trim());
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleCopyProgress = async () => {
    const code = exportProgressCode(userId);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setImportCode(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    }
  };

  const handleApplyImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importCode.trim()) return;
    const ok = await onImportProgressCode(importCode);
    setImportStatus(ok ? 'ok' : 'err');
    if (ok) {
      setImportCode('');
    }
    setTimeout(() => setImportStatus('idle'), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 bg-tactical-grid backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative max-w-md w-full max-h-[90vh] overflow-y-auto bg-slate-900 border-2 border-teal-400 clip-chamfer p-5 shadow-[8px_8px_0px_#020617] text-left">
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-50" />

        <div className="relative z-10">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-display text-lg font-black text-white uppercase tracking-wide">
              НАСТРОЙКИ
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="arcade-btn px-2.5 py-1 bg-slate-800 border border-slate-600 text-slate-300 font-display text-xs cursor-pointer hover:border-teal-400"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3 mb-5">
            {/* Nickname Editor */}
            <div className="bg-slate-950 border-2 border-slate-800 p-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="font-display text-xs text-white">ВАШ НИКНЕЙМ</div>
                {savedSuccess && (
                  <span className="text-[10px] text-teal-400 font-bold uppercase animate-pulse">
                    ✓ Сохранено
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 mb-2">
                Отображается в лобби, PvP битвах и комнате
              </div>
              <form onSubmit={handleSaveNick} className="flex gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={nickInput}
                  onChange={(e) => {
                    setNickInput(e.target.value);
                    setSavedSuccess(false);
                  }}
                  placeholder="Введите никнейм..."
                  className="flex-1 bg-slate-900 border border-slate-700 focus:border-teal-400 text-white text-xs px-3 py-2 outline-none clip-chamfer-sm font-display tracking-wider"
                />
                <button
                  type="submit"
                  className="arcade-btn px-3 py-2 bg-teal-400 hover:bg-teal-300 border border-teal-200 text-slate-950 font-display text-xs font-bold uppercase cursor-pointer"
                >
                  OK
                </button>
              </form>
            </div>

            {/* Sound Toggle */}
            <div className="flex items-center justify-between bg-slate-950 border-2 border-slate-800 p-3">
              <div>
                <div className="font-display text-xs text-white">ЗВУКОВЫЕ ЭФФЕКТЫ</div>
                <div className="text-[11px] text-slate-400">Включить или выключить звук</div>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className={`arcade-btn px-4 py-1.5 border-2 font-display text-xs cursor-pointer ${
                  muted
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-teal-400 border-teal-200 text-slate-950 font-bold'
                }`}
              >
                {muted ? 'ВЫКЛ' : 'ВКЛ'}
              </button>
            </div>

            {/* Articulated Knees Toggle */}
            <div className="flex items-center justify-between bg-slate-950 border-2 border-slate-800 p-3">
              <div>
                <div className="font-display text-xs text-white">КОЛЕНИ ПЕРСОНАЖЕЙ</div>
                <div className="text-[11px] text-slate-400">Разделение ног в коленях и анимация ходьбы</div>
              </div>
              <button
                type="button"
                onClick={onToggleArticulatedKnees}
                className={`arcade-btn px-4 py-1.5 border-2 font-display text-xs cursor-pointer ${
                  articulatedKnees
                    ? 'bg-teal-400 border-teal-200 text-slate-950 font-bold'
                    : 'bg-slate-800 border-slate-600 text-slate-400'
                }`}
              >
                {articulatedKnees ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            </div>

            {/* Old G-T 4.0 Model Toggle */}
            <div className="flex items-center justify-between bg-slate-950 border-2 border-slate-800 p-3">
              <div>
                <div className="font-display text-xs text-white">СТАРАЯ МОДЕЛЬ G-T4.0</div>
                <div className="text-[11px] text-slate-400">Включить классическую модель босса вместо ремодели</div>
              </div>
              <button
                type="button"
                onClick={onToggleOldGt4Model}
                className={`arcade-btn px-4 py-1.5 border-2 font-display text-xs cursor-pointer ${
                  oldGt4Model
                    ? 'bg-amber-400 border-amber-200 text-slate-950 font-bold'
                    : 'bg-slate-800 border-slate-600 text-slate-400'
                }`}
              >
                {oldGt4Model ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            </div>

            {/* FPS Counter Toggle */}
            <div className="flex items-center justify-between bg-slate-950 border-2 border-slate-800 p-3">
              <div>
                <div className="font-display text-xs text-white">СЧЕТЧИК FPS</div>
                <div className="text-[11px] text-slate-400">Отображать текущую частоту кадров в углу экрана</div>
              </div>
              <button
                type="button"
                onClick={onToggleShowFps}
                className={`arcade-btn px-4 py-1.5 border-2 font-display text-xs cursor-pointer ${
                  showFps
                    ? 'bg-teal-400 border-teal-200 text-slate-950 font-bold'
                    : 'bg-slate-800 border-slate-600 text-slate-400'
                }`}
              >
                {showFps ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            </div>

            {/* Max FPS Limiter */}
            <div className="bg-slate-950 border-2 border-slate-800 p-3">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="font-display text-xs text-white">ЛИМИТ FPS</div>
                <span className="font-mono-num text-[10px] font-bold text-cyan-300">
                  {maxFps > 0 ? `${maxFps} FPS` : 'БЕЗ ЛИМИТА'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mb-2">
                Ограничение сверху (не выше частоты экрана/браузера)
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {FPS_OPTIONS.map((opt) => {
                  const active = maxFps === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeMaxFps(opt.value)}
                      className={`arcade-btn py-1.5 border-2 font-mono-num text-[11px] font-bold cursor-pointer ${
                        active
                          ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto-Aim Toggle */}
            <div className="flex items-center justify-between bg-slate-950 border-2 border-slate-800 p-3">
              <div>
                <div className="font-display text-xs text-white">АВТО НАВОДКА</div>
                <div className="text-[11px] text-slate-400">
                  Отключает ручное прицеливание: атаки всегда летят ровно во врага
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleAutoAim}
                className={`arcade-btn px-4 py-1.5 border-2 font-display text-xs cursor-pointer ${
                  autoAim
                    ? 'bg-teal-400 border-teal-200 text-slate-950 font-bold'
                    : 'bg-slate-800 border-slate-600 text-slate-400'
                }`}
              >
                {autoAim ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            </div>

            {/* Clock Man Time Skip Auto-Aim Target Point */}
            <div className="flex items-center justify-between bg-slate-950 border-2 border-slate-800 p-3 gap-2">
              <div>
                <div className="font-display text-xs text-amber-300">ТАЙМ СКИП (АВТО НАВОДКА)</div>
                <div className="text-[11px] text-slate-400">
                  Куда телепортируется Titan Clock Man относительно врага при авто-наводке
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleClockmanSkipFar}
                className={`arcade-btn px-3 py-1.5 border-2 font-display text-xs shrink-0 cursor-pointer ${
                  clockmanSkipFar
                    ? 'bg-amber-400 border-amber-200 text-slate-950 font-bold'
                    : 'bg-teal-400 border-teal-200 text-slate-950 font-bold'
                }`}
              >
                {clockmanSkipFar ? 'ДАЛЬНЯЯ' : 'БЛИЖНЯЯ'}
              </button>
            </div>

            {/* Cloud Storage & Transfer Code */}
            <div className="bg-slate-950 border-2 border-slate-800 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-xs text-white">СОХРАНЕНИЕ ДАННЫХ</div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 border ${
                    cloudAvailable
                      ? 'bg-sky-500/15 border-sky-400/60 text-sky-300'
                      : isTelegram
                        ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                        : 'bg-slate-800 border-slate-600 text-slate-300'
                  }`}
                >
                  {cloudAvailable
                    ? '✈️ Telegram Cloud'
                    : isTelegram
                      ? '✈️ Telegram ID'
                      : '💾 Браузер + Сервер'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                {cloudAvailable
                  ? 'Прогресс синхронизируется с облаком Telegram автоматически.'
                  : 'Скопируйте код переноса, чтобы не потерять монеты и героев при смене ссылки.'}
              </div>

              <button
                type="button"
                onClick={handleCopyProgress}
                className="arcade-btn w-full py-1.5 bg-slate-800 hover:bg-slate-700 border border-teal-400/60 text-teal-200 font-display text-xs uppercase cursor-pointer"
              >
                {copiedCode ? '✓ КОД ПРОГРЕССА СКОПИРОВАН' : '📋 СКОПИРОВАТЬ КОД ПЕРЕНОСА'}
              </button>

              <form onSubmit={handleApplyImport} className="flex gap-2">
                <input
                  type="text"
                  value={importCode}
                  onChange={(e) => {
                    setImportCode(e.target.value);
                    setImportStatus('idle');
                  }}
                  placeholder="Код TITAN1-... или GIFT1-..."
                  className="flex-1 bg-slate-900 border border-slate-700 focus:border-teal-400 text-white text-xs px-2.5 py-1.5 outline-none clip-chamfer-sm font-mono-num"
                />
                <button
                  type="submit"
                  className="arcade-btn px-3 py-1.5 bg-amber-400 hover:bg-amber-300 border border-amber-200 text-slate-950 font-display text-xs font-bold uppercase cursor-pointer"
                >
                  ВОССТ.
                </button>
              </form>
              {importStatus === 'ok' && (
                <div className="text-[11px] text-emerald-400 font-bold">
                  ✓ Прогресс успешно восстановлен!
                </div>
              )}
              {importStatus === 'err' && (
                <div className="text-[11px] text-rose-400 font-bold">
                  ✕ Неверный код переноса
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="arcade-btn w-full py-2.5 bg-teal-400 hover:bg-teal-300 border-2 border-teal-200 text-slate-950 font-display text-xs tracking-wider uppercase cursor-pointer"
          >
            ГОТОВО
          </button>
        </div>
      </div>
    </div>
  );
};
