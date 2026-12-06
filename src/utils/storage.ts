import { DailyStats, TimerPreferences } from '../types/timer';

const STATS_STORAGE_KEY = 'timetimer_pomodoro_daily_stats_v1';
const PREFS_STORAGE_KEY = 'timetimer_pomodoro_prefs_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyDailyStats(dateKey: string = getLocalDateKey()): DailyStats {
  return {
    date: dateKey,
    completedCycles: 0,
    totalFocusMinutes: 0,
    sessions: [],
  };
}

export function loadDailyStats(): DailyStats {
  const todayKey = getLocalDateKey();
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return createEmptyDailyStats(todayKey);
    const parsed = JSON.parse(raw) as DailyStats;
    if (!parsed || parsed.date !== todayKey) {
      return createEmptyDailyStats(todayKey);
    }
    return {
      date: todayKey,
      completedCycles: Number.isFinite(parsed.completedCycles) ? parsed.completedCycles : 0,
      totalFocusMinutes: Number.isFinite(parsed.totalFocusMinutes) ? parsed.totalFocusMinutes : 0,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return createEmptyDailyStats(todayKey);
  }
}

export function saveDailyStats(stats: DailyStats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

const DEFAULT_PREFS: TimerPreferences = {
  isMuted: false,
  customMinutes: 30,
  notificationsEnabled: false,
};

export function loadPreferences(): TimerPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<TimerPreferences>;
    const customMinutes =
      typeof parsed.customMinutes === 'number' && parsed.customMinutes >= 1 && parsed.customMinutes <= 60
        ? Math.round(parsed.customMinutes)
        : DEFAULT_PREFS.customMinutes;
    return {
      isMuted: typeof parsed.isMuted === 'boolean' ? parsed.isMuted : DEFAULT_PREFS.isMuted,
      customMinutes,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : DEFAULT_PREFS.notificationsEnabled,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: TimerPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}
