import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Volume2, VolumeX } from 'lucide-react';
import { CompletionBanner } from './components/CompletionBanner';
import { ModeSelector } from './components/ModeSelector';
import { SessionStats } from './components/SessionStats';
import { TimeTimerDial } from './components/TimeTimerDial';
import { TimerControls } from './components/TimerControls';
import {
  CompletedSession,
  DailyStats,
  PRESET_MODES,
  TimerMode,
  TimerPreferences,
} from './types/timer';
import {
  isNotificationSupported,
  playCompletionChime,
  playDialTick,
  prepareAudio,
  requestNotificationPermission,
  sendBrowserNotification,
} from './utils/sound';
import {
  createEmptyDailyStats,
  getLocalDateKey,
  loadDailyStats,
  loadPreferences,
  saveDailyStats,
  savePreferences,
} from './utils/storage';

interface CompletionInfo {
  mode: TimerMode;
  minutes: number;
  nextMode: Exclude<TimerMode, 'custom'>;
}

function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getModeTitle(mode: TimerMode, durationMinutes: number): string {
  if (mode === 'custom') return `사용자 지정 (${durationMinutes}분)`;
  return `${PRESET_MODES[mode].shortLabel} (${durationMinutes}분)`;
}

export default function App() {
  const [prefs, setPrefs] = useState<TimerPreferences>(() => loadPreferences());
  const [stats, setStats] = useState<DailyStats>(() => loadDailyStats());

  const [mode, setMode] = useState<TimerMode>('focus');
  const [durationMinutes, setDurationMinutes] = useState<number>(PRESET_MODES.focus.defaultMinutes);
  const [remainingMs, setRemainingMs] = useState<number>(PRESET_MODES.focus.defaultMinutes * 60 * 1000);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completionInfo, setCompletionInfo] = useState<CompletionInfo | null>(null);

  const targetEndTimeRef = useRef<number | null>(null);
  const completionHandledRef = useRef<boolean>(false);
  const modeRef = useRef<TimerMode>(mode);
  const durationMinutesRef = useRef<number>(durationMinutes);
  const prefsRef = useRef<TimerPreferences>(prefs);
  const statsRef = useRef<DailyStats>(stats);

  modeRef.current = mode;
  durationMinutesRef.current = durationMinutes;
  prefsRef.current = prefs;
  statsRef.current = stats;

  // Persist preferences
  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  // Persist daily stats
  useEffect(() => {
    saveDailyStats(stats);
  }, [stats]);

  const getSuggestedNextMode = useCallback(
    (finishedMode: TimerMode, updatedCompletedCycles: number): Exclude<TimerMode, 'custom'> => {
      if (finishedMode === 'focus' || finishedMode === 'custom') {
        return updatedCompletedCycles > 0 && updatedCompletedCycles % 4 === 0
          ? 'longBreak'
          : 'shortBreak';
      }
      return 'focus';
    },
    []
  );

  const handleSessionComplete = useCallback(() => {
    if (completionHandledRef.current) return;
    completionHandledRef.current = true;

    targetEndTimeRef.current = null;
    setIsRunning(false);
    setRemainingMs(0);

    const finishedMode = modeRef.current;
    const finishedMinutes = durationMinutesRef.current;
    const currentPrefs = prefsRef.current;

    playCompletionChime(currentPrefs.isMuted);

    const isFocusSession = finishedMode === 'focus' || finishedMode === 'custom';
    const todayKey = getLocalDateKey();

    const prevStats = statsRef.current;
    const base = prevStats.date === todayKey ? prevStats : createEmptyDailyStats(todayKey);
    const nextCycles = isFocusSession ? base.completedCycles + 1 : base.completedCycles;
    const nextFocusMinutes = isFocusSession
      ? base.totalFocusMinutes + finishedMinutes
      : base.totalFocusMinutes;

    const nextModeForBanner = getSuggestedNextMode(finishedMode, nextCycles);

    const newSession: CompletedSession = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode: finishedMode,
      durationMinutes: finishedMinutes,
      completedAt: new Date().toISOString(),
    };

    const nextStats: DailyStats = {
      date: todayKey,
      completedCycles: nextCycles,
      totalFocusMinutes: nextFocusMinutes,
      sessions: [newSession, ...base.sessions].slice(0, 30),
    };

    statsRef.current = nextStats;
    setStats(nextStats);

    const completedTitle =
      finishedMode === 'custom'
        ? `사용자 지정 ${finishedMinutes}분 완료`
        : `${PRESET_MODES[finishedMode].label} ${finishedMinutes}분 완료`;

    const notifBody = isFocusSession
      ? '집중 세션이 끝났습니다. 잠시 휴식을 취하세요.'
      : '휴식이 끝났습니다. 다음 집중을 시작해 보세요.';

    if (currentPrefs.notificationsEnabled) {
      sendBrowserNotification(completedTitle, notifBody);
    }

    setCompletionInfo({
      mode: finishedMode,
      minutes: finishedMinutes,
      nextMode: nextModeForBanner,
    });
  }, [getSuggestedNextMode]);

  // Drift-free Date.now() timer loop (rAF for smooth 60fps SVG wedge + interval fallback for background tabs)
  useEffect(() => {
    if (!isRunning) return;

    let rafId = 0;

    const syncRemaining = () => {
      if (targetEndTimeRef.current === null) return;
      const nextRemaining = Math.max(0, targetEndTimeRef.current - Date.now());
      setRemainingMs(nextRemaining);
      if (nextRemaining <= 0) {
        handleSessionComplete();
      }
    };

    const tickFrame = () => {
      syncRemaining();
      if (targetEndTimeRef.current !== null) {
        rafId = window.requestAnimationFrame(tickFrame);
      }
    };

    rafId = window.requestAnimationFrame(tickFrame);
    const intervalId = window.setInterval(syncRemaining, 250);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
    };
  }, [isRunning, handleSessionComplete]);

  // Update browser tab title dynamically
  const formattedTime = formatCountdown(remainingMs);
  useEffect(() => {
    if (isRunning) {
      document.title = `${formattedTime} · ${getModeTitle(mode, durationMinutes)} — 타임 타이머`;
    } else {
      document.title = '타임 타이머 포모도로 — Time Timer Pomodoro';
    }
  }, [formattedTime, isRunning, mode, durationMinutes]);

  const applyMode = useCallback((nextMode: Exclude<TimerMode, 'custom'>, autoStart = false) => {
    const mins = PRESET_MODES[nextMode].defaultMinutes;
    const ms = mins * 60 * 1000;
    completionHandledRef.current = false;
    setCompletionInfo(null);
    setMode(nextMode);
    setDurationMinutes(mins);
    setRemainingMs(ms);

    if (autoStart) {
      prepareAudio();
      targetEndTimeRef.current = Date.now() + ms;
      setIsRunning(true);
    } else {
      targetEndTimeRef.current = null;
      setIsRunning(false);
    }
  }, []);

  const handleSelectCustomMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(60, Math.round(minutes)));
      const ms = clamped * 60 * 1000;
      completionHandledRef.current = false;
      setCompletionInfo(null);

      // Match preset mode if it coincides, otherwise mark custom
      setMode((prev) => {
        if (prev !== 'custom' && PRESET_MODES[prev].defaultMinutes === clamped) {
          return prev;
        }
        return 'custom';
      });

      setDurationMinutes(clamped);
      setRemainingMs(ms);

      if (isRunning) {
        targetEndTimeRef.current = Date.now() + ms;
      }
    },
    [isRunning]
  );

  const handleToggleRun = useCallback(() => {
    if (isRunning) {
      // Pause: freeze exact remaining ms from targetEndTimeRef
      if (targetEndTimeRef.current !== null) {
        setRemainingMs(Math.max(0, targetEndTimeRef.current - Date.now()));
      }
      targetEndTimeRef.current = null;
      setIsRunning(false);
      return;
    }

    // Start or restart if already at 0
    prepareAudio();
    completionHandledRef.current = false;
    setCompletionInfo(null);

    const startMs = remainingMs > 0 ? remainingMs : durationMinutes * 60 * 1000;
    if (remainingMs <= 0) {
      setRemainingMs(startMs);
    }
    targetEndTimeRef.current = Date.now() + startMs;
    setIsRunning(true);
  }, [isRunning, remainingMs, durationMinutes]);

  const handleReset = useCallback(() => {
    const ms = durationMinutes * 60 * 1000;
    completionHandledRef.current = false;
    targetEndTimeRef.current = null;
    setIsRunning(false);
    setCompletionInfo(null);
    setRemainingMs(ms);
  }, [durationMinutes]);

  const handleSkip = useCallback(() => {
    const nextMode = getSuggestedNextMode(mode, stats.completedCycles);
    applyMode(nextMode, false);
  }, [mode, stats.completedCycles, getSuggestedNextMode, applyMode]);

  const handleToggleMute = () => {
    prepareAudio();
    setPrefs((prev) => ({ ...prev, isMuted: !prev.isMuted }));
  };

  const handleToggleNotification = async () => {
    if (!isNotificationSupported()) return;
    if (prefs.notificationsEnabled) {
      setPrefs((prev) => ({ ...prev, notificationsEnabled: false }));
      return;
    }
    const permission = await requestNotificationPermission();
    if (permission === 'granted') {
      setPrefs((prev) => ({ ...prev, notificationsEnabled: true }));
    } else {
      setPrefs((prev) => ({ ...prev, notificationsEnabled: false }));
    }
  };

  const handleClearStats = () => {
    setStats(createEmptyDailyStats(getLocalDateKey()));
  };

  // Global keyboard shortcuts (Space: Start/Pause, R: Reset)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      if (tagName === 'input' || tagName === 'textarea' || tagName === 'button' || target?.getAttribute('role') === 'slider') {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleRun, handleReset]);

  const activeModeTitle = getModeTitle(mode, durationMinutes);
  const notificationSupported = isNotificationSupported();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F4F2] text-zinc-900">
      {/* Clean top header bar */}
      <header className="w-full border-b border-zinc-200/80 bg-[#F4F4F2]/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0">
            타임 타이머 포모도로
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {notificationSupported && (
              <button
                type="button"
                onClick={handleToggleNotification}
                aria-pressed={prefs.notificationsEnabled}
                title="브라우저 완료 알림 설정"
                className={`min-h-[40px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                  prefs.notificationsEnabled
                    ? 'bg-zinc-900 text-white'
                    : 'bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                }`}
              >
                {prefs.notificationsEnabled ? (
                  <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <BellOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {prefs.notificationsEnabled ? '브라우저 알림 켜짐' : '브라우저 알림'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={!prefs.isMuted}
              title={prefs.isMuted ? '알림음 켜기' : '알림음 음소거'}
              className={`min-h-[40px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                prefs.isMuted
                  ? 'bg-white border border-zinc-200 text-zinc-500 hover:text-zinc-900'
                  : 'bg-white border border-zinc-200 text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              {prefs.isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
              )}
              <span>{prefs.isMuted ? '음소거' : '알림음 켜짐'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main studio workbench */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10">
        {completionInfo && (
          <CompletionBanner
            completedMode={completionInfo.mode}
            completedMinutes={completionInfo.minutes}
            nextMode={completionInfo.nextMode}
            onStartNext={() => applyMode(completionInfo.nextMode, true)}
            onDismiss={() => setCompletionInfo(null)}
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left / Primary Focus Stage: Physical Time Timer + Digital Readout + Controls */}
          <div className="lg:col-span-7 flex flex-col items-center">
            {/* Digital Mode & MM:SS Readout above the dial */}
            <div className="w-full max-w-[430px] flex items-end justify-between gap-4 mb-4 sm:mb-5 px-1">
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-500">현재 세션</p>
                <p className="text-base sm:text-lg font-bold text-zinc-900 truncate mt-0.5">
                  {activeModeTitle}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-medium text-zinc-500">남은 시간</p>
                <p
                  className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 font-mono-tabular leading-none mt-0.5"
                  aria-live="off"
                >
                  {formattedTime}
                </p>
              </div>
            </div>

            {/* Iconic Rounded-Square Time Timer SVG Dial */}
            <div className="w-full flex justify-center">
              <TimeTimerDial
                remainingMs={remainingMs}
                totalMs={durationMinutes * 60 * 1000}
                isRunning={isRunning}
                onSelectMinutes={handleSelectCustomMinutes}
                onDragStep={() => playDialTick(prefs.isMuted)}
              />
            </div>

            {/* Transport Controls */}
            <div className="w-full max-w-[430px] mt-5 sm:mt-6">
              <TimerControls
                isRunning={isRunning}
                isCompleted={remainingMs === 0}
                onToggleRun={handleToggleRun}
                onReset={handleReset}
                onSkip={handleSkip}
              />
            </div>
          </div>

          {/* Right / Secondary Column: Mode Presets, Custom Time & Today's Session Records */}
          <div className="lg:col-span-5 flex flex-col gap-5 w-full max-w-[540px] mx-auto lg:max-w-none">
            <ModeSelector
              activeMode={mode}
              durationMinutes={durationMinutes}
              onSelectMode={(nextMode) => applyMode(nextMode, false)}
              onChangeCustomMinutes={handleSelectCustomMinutes}
            />

            <SessionStats stats={stats} onClearStats={handleClearStats} />
          </div>
        </div>
      </main>
    </div>
  );
}
