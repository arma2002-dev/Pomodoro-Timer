import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { PRESET_MODES, TimerMode } from '../types/timer';

interface ModeSelectorProps {
  activeMode: TimerMode;
  durationMinutes: number;
  onSelectMode: (mode: Exclude<TimerMode, 'custom'>) => void;
  onChangeCustomMinutes: (minutes: number) => void;
}

const PRESET_ORDER: Exclude<TimerMode, 'custom'>[] = ['focus', 'shortBreak', 'longBreak'];

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  activeMode,
  durationMinutes,
  onSelectMode,
  onChangeCustomMinutes,
}) => {
  return (
    <section className="bg-white rounded-2xl border border-zinc-200/90 p-5">
      <div className="flex items-baseline justify-between mb-3.5">
        <h2 className="text-sm font-semibold text-zinc-900">세션 모드</h2>
        <span className="text-xs text-zinc-500 tabular-nums">
          {activeMode === 'custom' ? `사용자 지정 · ${durationMinutes}분` : PRESET_MODES[activeMode].description}
        </span>
      </div>

      {/* Preset mode segmented buttons */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-xl" role="tablist" aria-label="타이머 모드 선택">
        {PRESET_ORDER.map((modeKey) => {
          const mode = PRESET_MODES[modeKey];
          const isSelected = activeMode === modeKey;
          return (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectMode(modeKey)}
              className={`min-h-[44px] px-2 py-2 rounded-lg text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                isSelected
                  ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                  : 'text-zinc-600 hover:text-zinc-900 font-medium'
              }`}
            >
              <span className="block text-xs sm:text-sm whitespace-nowrap truncate">{mode.label}</span>
              <span
                className={`block text-[11px] tabular-nums mt-0.5 ${
                  isSelected ? 'text-red-600 font-semibold' : 'text-zinc-400'
                }`}
              >
                {mode.defaultMinutes}분
              </span>
            </button>
          );
        })}
      </div>

      {/* Custom duration 1~60 minutes */}
      <div className="mt-5 pt-4 border-t border-zinc-100">
        <div className="flex items-center justify-between mb-2.5">
          <label htmlFor="custom-minutes-slider" className="text-xs font-medium text-zinc-600">
            사용자 지정 시간 (1~60분)
          </label>
          <span className="text-sm font-semibold text-zinc-900 font-mono-tabular">
            {durationMinutes}분
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onChangeCustomMinutes(Math.max(1, durationMinutes - 1))}
            disabled={durationMinutes <= 1}
            aria-label="1분 줄이기"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>

          <input
            id="custom-minutes-slider"
            type="range"
            min={1}
            max={60}
            step={1}
            value={durationMinutes}
            onChange={(e) => onChangeCustomMinutes(Number(e.target.value))}
            aria-label="타이머 시간 분 단위 조절"
            className="timer-slider flex-1 cursor-pointer"
          />

          <button
            type="button"
            onClick={() => onChangeCustomMinutes(Math.min(60, durationMinutes + 1))}
            disabled={durationMinutes >= 60}
            aria-label="1분 늘리기"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Quick minute shortcuts */}
        <div className="mt-3 flex items-center justify-between gap-1.5">
          {[10, 20, 30, 45, 60].map((presetMin) => {
            const isCurrent = durationMinutes === presetMin;
            return (
              <button
                key={presetMin}
                type="button"
                onClick={() => onChangeCustomMinutes(presetMin)}
                className={`min-h-[36px] flex-1 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
                }`}
              >
                {presetMin}분
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
