import React, { useState } from 'react';

interface SecretCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCoins: (amount: number) => void;
  onRedeemGiftCode?: (rawCode: string) => Promise<{ ok: boolean; message: string }>;
}

export const SecretCodeModal: React.FC<SecretCodeModalProps> = ({
  isOpen,
  onClose,
  onAddCoins,
  onRedeemGiftCode,
}) => {
  const [code, setCode] = useState('');
  const [successText, setSuccessText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    setErrorText(null);
    if (!trimmed) {
      setErrorText('Введите код!');
      return;
    }
    if (trimmed === '772171319') {
      onAddCoins(1000);
      setSuccessText('+1000 МОНЕТ ДОБАВЛЕНО! 🪙');
      setTimeout(() => {
        setSuccessText(null);
        setCode('');
        onClose();
      }, 1200);
      return;
    }
    if (onRedeemGiftCode && (trimmed.startsWith('GIFT1-') || trimmed.includes('grant=GIFT1-'))) {
      const res = await onRedeemGiftCode(trimmed);
      if (res.ok) {
        setSuccessText(res.message);
        setTimeout(() => {
          setSuccessText(null);
          setCode('');
          onClose();
        }, 1600);
      } else {
        setErrorText(res.message);
      }
      return;
    }
    setErrorText('Неверный код!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative max-w-sm w-full bg-slate-900 border-2 border-teal-400 clip-chamfer p-5 text-center shadow-[6px_6px_0px_#020617]">
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-50" />
        <div className="relative z-10">
          <h2 className="font-display text-base font-black text-teal-300 uppercase mb-3">
            СЕКРЕТНЫЙ КОД / ПОДАРОК
          </h2>
          {successText ? (
            <div className="py-4 font-display text-emerald-400 text-sm font-black uppercase animate-bounce">
              {successText}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (errorText) setErrorText(null);
                }}
                placeholder="Код или GIFT1-..."
                className="w-full px-3 py-2 bg-slate-950 border-2 border-slate-700 text-center font-mono-num text-white text-sm focus:border-teal-400 focus:outline-none clip-chamfer-sm"
                autoFocus
              />
              {errorText && (
                <div className="text-xs font-bold text-rose-400">{errorText}</div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setErrorText(null);
                    onClose();
                  }}
                  className="arcade-btn flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 text-xs font-bold uppercase cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="arcade-btn flex-1 py-1.5 bg-teal-400 hover:bg-teal-300 border border-teal-200 text-slate-950 text-xs font-black uppercase cursor-pointer"
                >
                  Активировать
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
