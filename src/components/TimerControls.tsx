import React from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';

interface TimerControlsProps {
  isRunning: boolean;
  isCompleted: boolean;
  onToggleRun: () => void;
  onReset: () => void;
  onSkip: () => void;
}

export const TimerControls: React.FC<TimerControlsProps> = ({
  isRunning,
  isCompleted,
  onToggleRun,
  onReset,
  onSkip,
}) => {
  return (
    <div className="flex items-center justify-center gap-2.5 sm:gap-3 w-full">
      <button
        type="button"
        onClick={onReset}
        title="초기화 (R)"
        aria-label="타이머 초기화"
        className="min-h-[48px] min-w-[48px] px-4 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white text-zinc-700 text-sm font-medium hover:bg-zinc-50 hover:text-zinc-900 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
      >
        <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>초기화</span>
      </button>

      <button
        type="button"
        onClick={onToggleRun}
        title={isRunning ? '일시정지 (Space)' : '시작 (Space)'}
        className={`min-h-[48px] flex-1 max-w-[200px] px-6 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl text-sm sm:text-base font-semibold active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
          isRunning
            ? 'bg-zinc-900 text-white hover:bg-zinc-800 focus-visible:ring-zinc-900'
            : 'bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-600/20 focus-visible:ring-red-600'
        }`}
      >
        {isRunning ? (
          <>
            <Pause className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>일시정지</span>
          </>
        ) : (
          <>
            <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>{isCompleted ? '다시 시작' : '시작'}</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onSkip}
        title="다음 세션으로 건너뛰기"
        aria-label="다음 세션으로 건너뛰기"
        className="min-h-[48px] min-w-[48px] px-4 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white text-zinc-700 text-sm font-medium hover:bg-zinc-50 hover:text-zinc-900 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
      >
        <span className="hidden xs:inline sm:inline">다음 세션</span>
        <SkipForward className="w-4 h-4 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
};
