import React from 'react';
import { getFirestoreUpgradeUrl, isQuotaExceededError } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuota: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isQuota: false,
    };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const rawMsg = error instanceof Error ? error.message : String(error || 'Неизвестная ошибка');
    return {
      hasError: true,
      errorMessage: rawMsg,
      isQuota: isQuotaExceededError(error),
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border-2 border-rose-500 p-5 shadow-[8px_8px_0px_#020617] space-y-3">
          <h1 className="font-display text-lg font-black text-rose-400 uppercase">
            {this.state.isQuota ? 'Лимит базы данных исчерпан' : 'Ошибка приложения'}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {this.state.isQuota
              ? 'Дневной бесплатный лимит Firebase Firestore достигнут. Он обновится завтра в полночь по тихоокеанскому времени (PST/PDT). Локальный прогресс в браузере сохранён.'
              : 'Произошла непредвиденная ошибка. Попробуйте перезагрузить игру — ваш локальный прогресс сохранён.'}
          </p>
          {this.state.isQuota && (
            <div className="text-[11px] text-amber-300 break-all">
              Консоль БД:{' '}
              <a
                href={getFirestoreUpgradeUrl()}
                rel="noreferrer"
                className="underline text-cyan-300"
              >
                Firebase Firestore Console
              </a>
            </div>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="arcade-btn w-full py-2 bg-teal-400 hover:bg-teal-300 border-2 border-teal-200 text-slate-950 font-display text-xs font-bold uppercase cursor-pointer"
          >
            ПЕРЕЗАГРУЗИТЬ
          </button>
        </div>
      </div>
    );
  }
}
