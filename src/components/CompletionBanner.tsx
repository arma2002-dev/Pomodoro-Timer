import React from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { PRESET_MODES, TimerMode } from '../types/timer';

interface CompletionBannerProps {
  completedMode: TimerMode;
  completedMinutes: number;
  nextMode: Exclude<TimerMode, 'custom'>;
  onStartNext: () => void;
  onDismiss: () => void;
}

export const CompletionBanner: React.FC<CompletionBannerProps> = ({
  completedMode,
  completedMinutes,
  nextMode,
  onStartNext,
  onDismiss,
}) => {
  const completedLabel =
    completedMode === 'custom' ? `사용자 지정 ${completedMinutes}분` : `${PRESET_MODES[completedMode].label} ${completedMinutes}분`;
  const nextLabel = PRESET_MODES[nextMode].label;
  const nextMinutes = PRESET_MODES[nextMode].defaultMinutes;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-5 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3.5 text-zinc-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <CheckCircle2 className="w-5 h-5 text-red-600 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-zinc-900">
            {completedLabel} 세션이 완료되었습니다
          </p>
          <p className="text-xs text-zinc-600 mt-0.5">
            {completedMode === 'focus' || completedMode === 'custom'
              ? `잠시 숨을 고르고 ${nextLabel}(${nextMinutes}분)을 시작해 보세요.`
              : `휴식이 끝났습니다. 다시 집중(${nextMinutes}분)할 준비가 되셨나요?`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={onStartNext}
          className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
        >
          <span>
            {nextLabel} ({nextMinutes}분) 시작
          </span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="완료 알림 닫기"
          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-zinc-500 hover:bg-red-100/70 hover:text-zinc-900 transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
