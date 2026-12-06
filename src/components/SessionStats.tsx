import React from 'react';
import { Trash2 } from 'lucide-react';
import { DailyStats, PRESET_MODES, TimerMode } from '../types/timer';

interface SessionStatsProps {
  stats: DailyStats;
  onClearStats: () => void;
}

function formatTotalMinutes(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0분';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}분`;
  if (mins === 0) return `${hours}시간`;
  return `${hours}시간 ${mins}분`;
}

function formatSessionTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function getModeLabel(mode: TimerMode): string {
  if (mode === 'custom') return '사용자 지정';
  return PRESET_MODES[mode].label;
}

export const SessionStats: React.FC<SessionStatsProps> = ({ stats, onClearStats }) => {
  const cycleProgress = stats.completedCycles % 4;
  const recentSessions = stats.sessions.slice(0, 5);

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/90 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-zinc-900">오늘의 집중 기록</h2>
        {stats.sessions.length > 0 && (
          <button
            type="button"
            onClick={onClearStats}
            aria-label="오늘 기록 초기화"
            className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs text-zinc-500 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>기록 비우기</span>
          </button>
        )}
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-4 pb-4 border-b border-zinc-100">
        <div>
          <p className="text-xs text-zinc-500">완료한 사이클</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums">
            {stats.completedCycles}
            <span className="ml-1 text-sm font-medium text-zinc-500">회</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">누적 집중 시간</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums">
            {formatTotalMinutes(stats.totalFocusMinutes)}
          </p>
        </div>
      </div>

      {/* 4-cycle Pomodoro cadence indicator */}
      <div className="py-4 border-b border-zinc-100">
        <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
          <span>긴 휴식까지 사이클 진행</span>
          <span className="tabular-nums font-medium text-zinc-700">
            {stats.completedCycles > 0 && cycleProgress === 0 ? '4 / 4 완료' : `${cycleProgress} / 4`}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2" aria-label={`현재 4사이클 중 ${cycleProgress}회 완료`}>
          {[0, 1, 2, 3].map((step) => {
            const isFilled =
              stats.completedCycles > 0 && cycleProgress === 0 ? true : step < cycleProgress;
            return (
              <div
                key={step}
                className={`h-2 rounded-sm transition-colors ${
                  isFilled ? 'bg-red-600' : 'bg-zinc-200'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Recent sessions today */}
      <div className="pt-4">
        {recentSessions.length === 0 ? (
          <p className="text-xs text-zinc-500 py-2">
            아직 오늘 완료한 세션이 없습니다. 첫 포모도로를 시작해 보세요.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {recentSessions.map((session) => (
              <li key={session.id} className="py-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-medium truncate ${
                      session.mode === 'focus' || session.mode === 'custom'
                        ? 'text-zinc-900'
                        : 'text-zinc-500'
                    }`}
                  >
                    {getModeLabel(session.mode)}
                  </span>
                  <span aria-hidden="true" className="text-zinc-300">
                    ·
                  </span>
                  <span className="text-zinc-500 tabular-nums">{session.durationMinutes}분</span>
                </div>
                <span className="text-zinc-400 tabular-nums shrink-0">
                  {formatSessionTime(session.completedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
