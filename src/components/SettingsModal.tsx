import React, { useState, useEffect } from 'react';
import { exportProgressCode, type SaveAllCloudsResult } from '../utils/userProfile';
import { getFirestoreUpgradeUrl } from '../firebase';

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
  firebaseUserEmail?: string | null;
  firebaseEmailVerified?: boolean;
  isFirebaseAdmin?: boolean;
  firebaseQuotaExceeded?: boolean;
  hasUnsavedChanges?: boolean;
  lastCloudSaveAt?: number | null;
  manualSaveCooldown?: number;
  manualSaving?: boolean;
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
  onUnlockAllWithCode: (code: string) => Promise<boolean>;
  onManualSaveAll: () => Promise<SaveAllCloudsResult | null>;
  onGoogleSignIn: () => Promise<{ ok: boolean; error?: string }>;
  onGoogleSignOut: () => Promise<void>;
  onAdminSyncRestored: () => Promise<{ ok: boolean; count: number; errorMessage?: string }>;
  onAdminBackupServer: () => Promise<{
    ok: boolean;
    skipped?: boolean;
    playerCount?: number;
    pendingGrantCount?: number;
    errorMessage?: string;
  }>;
  onAdminRestoreServer: () => Promise<{
    ok: boolean;
    empty?: boolean;
    addedPlayers?: number;
    updatedPlayers?: number;
    addedGrants?: number;
    totalPlayers?: number;
    totalPendingGrants?: number;
    errorMessage?: string;
  }>;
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
  firebaseUserEmail = null,
  firebaseEmailVerified = false,
  isFirebaseAdmin = false,
  firebaseQuotaExceeded = false,
  hasUnsavedChanges = false,
  lastCloudSaveAt = null,
  manualSaveCooldown = 0,
  manualSaving = false,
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
  onUnlockAllWithCode,
  onManualSaveAll,
  onGoogleSignIn,
  onGoogleSignOut,
  onAdminSyncRestored,
  onAdminBackupServer,
  onAdminRestoreServer,
}) => {
  const [nickInput, setNickInput] = useState(currentNickname);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [unlockPromptOpen, setUnlockPromptOpen] = useState(false);
  const [unlockCode, setUnlockCode] = useState('');
  const [unlockStatus, setUnlockStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [manualSaveResult, setManualSaveResult] = useState<SaveAllCloudsResult | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminSeedMsg, setAdminSeedMsg] = useState<string | null>(null);
  const [adminSeedBusy, setAdminSeedBusy] = useState(false);
  const [adminServerBusy, setAdminServerBusy] = useState<'idle' | 'backup' | 'restore'>('idle');
  const [adminServerMsg, setAdminServerMsg] = useState<string | null>(null);

  useEffect(() => {
    setNickInput(currentNickname);
    setSavedSuccess(false);
    setCopiedCode(false);
    setImportCode('');
    setImportStatus('idle');
    setUnlockPromptOpen(false);
    setUnlockCode('');
    setUnlockStatus('idle');
    setAuthError(null);
    setAdminSeedMsg(null);
    setAdminServerMsg(null);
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

  const handleApplyUnlockAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockCode.trim()) return;
    const ok = await onUnlockAllWithCode(unlockCode);
    setUnlockStatus(ok ? 'ok' : 'err');
    if (ok) {
      setUnlockCode('');
      setTimeout(() => {
        setUnlockPromptOpen(false);
        setUnlockStatus('idle');
      }, 1500);
    }
  };

  const handleClickSaveAll = async () => {
    if (manualSaving || manualSaveCooldown > 0) return;
    const res = await onManualSaveAll();
    if (res) {
      setManualSaveResult(res);
    }
  };

  const handleClickGoogleAuth = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (firebaseUserEmail) {
        await onGoogleSignOut();
      } else {
        const res = await onGoogleSignIn();
        if (!res.ok && res.error) {
          setAuthError(res.error);
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleClickAdminSeed = async () => {
    setAdminSeedBusy(true);
    setAdminSeedMsg(null);
    try {
      const res = await onAdminSyncRestored();
      if (res.ok) {
        setAdminSeedMsg(`✓ В Firestore записано записей: ${res.count}`);
      } else {
        setAdminSeedMsg(`✕ ${res.errorMessage || 'Ошибка записи'}`);
      }
    } finally {
      setAdminSeedBusy(false);
    }
  };

  const handleClickAdminBackupServer = async () => {
    setAdminServerBusy('backup');
    setAdminServerMsg(null);
    try {
      const res = await onAdminBackupServer();
      if (res.ok) {
        setAdminServerMsg(
          res.skipped
            ? `✓ База уже актуальна (${res.playerCount ?? 0} игр., ${res.pendingGrantCount ?? 0} /give) — 0 записей`
            : `✓ База сохранена: ${res.playerCount ?? 0} игр., ${res.pendingGrantCount ?? 0} /give (1 запись)`
        );
      } else {
        setAdminServerMsg(`✕ ${res.errorMessage || 'Ошибка бэкапа'}`);
      }
    } finally {
      setAdminServerBusy('idle');
    }
  };

  const handleClickAdminRestoreServer = async () => {
    setAdminServerBusy('restore');
    setAdminServerMsg(null);
    try {
      const res = await onAdminRestoreServer();
      if (res.ok && res.empty) {
        setAdminServerMsg('• В облаке пока нет снимка базы.');
      } else if (res.ok) {
        setAdminServerMsg(
          `✓ Восстановлено: +${res.addedPlayers ?? 0} игр., обн. ${res.updatedPlayers ?? 0}, +${res.addedGrants ?? 0} /give (всего ${res.totalPlayers ?? 0})`
        );
      } else {
        setAdminServerMsg(`✕ ${res.errorMessage || 'Ошибка восстановления'}`);
      }
    } finally {
      setAdminServerBusy('idle');
    }
  };

  const formattedLastSave = lastCloudSaveAt
    ? new Date(lastCloudSaveAt).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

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

            {/* Cloud Storage, Firebase Firestore & Manual Save All */}
            <div className="bg-slate-950 border-2 border-slate-800 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-display text-xs text-white">СОХРАНЕНИЕ ДАННЫХ</div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {firebaseUserEmail && firebaseEmailVerified && (
                    <span className="text-[10px] font-bold px-2 py-0.5 border bg-emerald-500/15 border-emerald-400/60 text-emerald-300">
                      🔥 Firebase
                    </span>
                  )}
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
                      ? '✈️ TG Cloud'
                      : isTelegram
                        ? '✈️ Telegram ID'
                        : '💾 Браузер'}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 leading-snug">
                Для экономии лимита Firebase прогресс сохраняется пакетами (не на каждое действие). Нажмите кнопку ниже, чтобы сохранить вручную (раз в 30 сек).
              </div>

              {/* Manual Save All button with 30-second cooldown */}
              <button
                type="button"
                disabled={manualSaving || manualSaveCooldown > 0}
                onClick={handleClickSaveAll}
                className={`arcade-btn w-full py-2 border-2 font-display text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-2 ${
                  manualSaving || manualSaveCooldown > 0
                    ? 'bg-slate-800 border-slate-700 text-slate-400 cursor-not-allowed'
                    : 'bg-emerald-400 hover:bg-emerald-300 border-emerald-200 text-slate-950 cursor-pointer'
                }`}
              >
                {manualSaving ? (
                  <span>⏳ СОХРАНЕНИЕ...</span>
                ) : manualSaveCooldown > 0 ? (
                  <span className="font-mono-num">⏳ СОХРАНИТЬ ВСЁ ({manualSaveCooldown}с)</span>
                ) : (
                  <span>💾 СОХРАНИТЬ ВСЁ</span>
                )}
              </button>

              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>
                  {hasUnsavedChanges ? '• Есть несохранённые изменения' : '✓ Актуально'}
                </span>
                {formattedLastSave && (
                  <span className="font-mono-num text-slate-300">Сохранено: {formattedLastSave}</span>
                )}
              </div>

              {manualSaveResult && (
                <div className="text-[10px] bg-slate-900 border border-slate-700 px-2.5 py-1.5 space-y-0.5">
                  <div className="text-emerald-300 font-bold">
                    ✓ Сохранено:{' '}
                    {[
                      'локально',
                      manualSaveResult.firestoreSaved ? 'Firebase Firestore' : null,
                      manualSaveResult.telegramSaved ? 'Telegram Cloud' : null,
                      manualSaveResult.serverSaved ? 'сервер' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  {!manualSaveResult.firestoreSignedIn && (
                    <div className="text-slate-400">
                      Войдите через Google ниже, чтобы сохранять также в Firebase Firestore.
                    </div>
                  )}
                  {manualSaveResult.firestoreSignedIn &&
                    !manualSaveResult.firestoreSaved &&
                    !manualSaveResult.quotaExceeded && (
                      <div className="text-rose-400">
                        Firebase: не удалось записать ({manualSaveResult.errorMessage || 'проверьте сеть'}).
                      </div>
                    )}
                </div>
              )}

              {firebaseQuotaExceeded && (
                <div className="text-[10px] bg-rose-950/60 border border-rose-500/60 text-rose-200 px-2.5 py-1.5 leading-snug">
                  Дневной бесплатный лимит Firebase Firestore исчерпан — он обновится завтра в полночь по тихоокеанскому времени.{' '}
                  <a
                    href={getFirestoreUpgradeUrl()}
                    rel="noreferrer"
                    className="underline text-amber-300"
                  >
                    Открыть Firestore Console
                  </a>
                </div>
              )}

              {/* Firebase Google Auth Link */}
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                {firebaseUserEmail ? (
                  <div className="flex items-center justify-between gap-2 bg-slate-900 border border-emerald-500/40 px-2.5 py-1.5">
                    <div className="min-w-0">
                      <div className="text-[10px] text-emerald-300 font-display uppercase">
                        Firebase подключён
                      </div>
                      <div className="text-[11px] text-white truncate">{firebaseUserEmail}</div>
                    </div>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleClickGoogleAuth}
                      className="arcade-btn px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 font-display text-[10px] uppercase shrink-0 cursor-pointer"
                    >
                      ВЫЙТИ
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleClickGoogleAuth}
                    className="arcade-btn w-full py-1.5 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/70 text-sky-200 font-display text-xs uppercase cursor-pointer disabled:opacity-50"
                  >
                    {authBusy ? '⏳ ПОДКЛЮЧЕНИЕ...' : '🔥 ВОЙТИ ЧЕРЕЗ GOOGLE (FIREBASE)'}
                  </button>
                )}
                {authError && (
                  <div className="text-[10px] text-rose-400 leading-snug">{authError}</div>
                )}
                {isFirebaseAdmin && (
                  <div className="pt-1.5 space-y-1.5 border-t border-slate-800/80">
                    <div className="text-[10px] text-amber-300/90 font-display uppercase tracking-wide">
                      Облачный бэкап базы бота (/base и /give)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={adminServerBusy !== 'idle'}
                        onClick={handleClickAdminBackupServer}
                        className="arcade-btn py-1.5 px-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/70 text-emerald-200 font-display text-[10px] uppercase cursor-pointer disabled:opacity-50"
                      >
                        {adminServerBusy === 'backup' ? '⏳ СОХР...' : '💾 БЭКАП БАЗЫ'}
                      </button>
                      <button
                        type="button"
                        disabled={adminServerBusy !== 'idle'}
                        onClick={handleClickAdminRestoreServer}
                        className="arcade-btn py-1.5 px-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/70 text-cyan-200 font-display text-[10px] uppercase cursor-pointer disabled:opacity-50"
                      >
                        {adminServerBusy === 'restore' ? '⏳ ЗАГР...' : '♻️ ВОССТ. БАЗУ'}
                      </button>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">
                      1 запись на всю базу (пропускает, если изменений нет). Авто-восстановление при входе админа и проверка раз в 10 мин.
                    </div>
                    {adminServerMsg && (
                      <div
                        className={`text-[10px] font-bold ${
                          adminServerMsg.startsWith('✓')
                            ? 'text-emerald-400'
                            : adminServerMsg.startsWith('•')
                              ? 'text-slate-300'
                              : 'text-rose-400'
                        }`}
                      >
                        {adminServerMsg}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={adminSeedBusy}
                      onClick={handleClickAdminSeed}
                      className="arcade-btn w-full py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/70 text-amber-200 font-display text-[11px] uppercase cursor-pointer disabled:opacity-50"
                    >
                      {adminSeedBusy
                        ? '⏳ ЗАПИСЬ В FIRESTORE...'
                        : '📦 ЗАПИСАТЬ БЭКАП 4 ИГРОКОВ В FIRESTORE'}
                    </button>
                    {adminSeedMsg && (
                      <div
                        className={`text-[10px] font-bold ${
                          adminSeedMsg.startsWith('✓') ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {adminSeedMsg}
                      </div>
                    )}
                  </div>
                )}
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

            {/* Unlock All by Secret Code */}
            <div className="bg-slate-950 border-2 border-amber-500/40 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-display text-xs text-amber-300">ПОЛУЧИТЬ ВСЁ</div>
                  <div className="text-[11px] text-slate-400">
                    Открыть всех персонажей и монеты по секретному коду
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUnlockPromptOpen((prev) => !prev);
                    setUnlockCode('');
                    setUnlockStatus('idle');
                  }}
                  className="arcade-btn px-3 py-1.5 bg-amber-400 hover:bg-amber-300 border-2 border-amber-200 text-slate-950 font-display text-xs font-bold uppercase shrink-0 cursor-pointer"
                >
                  ПОЛУЧИТЬ ВСЁ
                </button>
              </div>

              {unlockPromptOpen && (
                <form
                  onSubmit={handleApplyUnlockAll}
                  className="pt-2 border-t border-slate-800 space-y-2"
                >
                  <div className="text-[11px] text-amber-200 font-display uppercase tracking-wide">
                    Введите код:
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      autoFocus
                      value={unlockCode}
                      onChange={(e) => {
                        setUnlockCode(e.target.value);
                        setUnlockStatus('idle');
                      }}
                      placeholder="Введите код..."
                      className="flex-1 bg-slate-900 border border-amber-400/60 focus:border-amber-300 text-white text-xs px-2.5 py-1.5 outline-none clip-chamfer-sm font-mono-num tracking-wider"
                    />
                    <button
                      type="submit"
                      className="arcade-btn px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 border border-emerald-200 text-slate-950 font-display text-xs font-bold uppercase cursor-pointer"
                    >
                      ОК
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUnlockPromptOpen(false);
                        setUnlockCode('');
                        setUnlockStatus('idle');
                      }}
                      className="arcade-btn px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 font-display text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  {unlockStatus === 'ok' && (
                    <div className="text-[11px] text-emerald-400 font-bold">
                      ✓ Выдано +100 000 🪙 и все персонажи!
                    </div>
                  )}
                  {unlockStatus === 'err' && (
                    <div className="text-[11px] text-rose-400 font-bold">
                      ✕ Неверный код
                    </div>
                  )}
                </form>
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
