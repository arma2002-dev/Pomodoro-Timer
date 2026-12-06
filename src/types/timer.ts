export type TimerMode = 'focus' | 'shortBreak' | 'longBreak' | 'custom';

export interface ModeDefinition {
  id: TimerMode;
  label: string;
  shortLabel: string;
  defaultMinutes: number;
  description: string;
}

export const PRESET_MODES: Record<Exclude<TimerMode, 'custom'>, ModeDefinition> = {
  focus: {
    id: 'focus',
    label: '포모도로',
    shortLabel: '집중',
    defaultMinutes: 25,
    description: '25분 집중 세션',
  },
  shortBreak: {
    id: 'shortBreak',
    label: '짧은 휴식',
    shortLabel: '짧은 휴식',
    defaultMinutes: 5,
    description: '5분 가벼운 휴식',
  },
  longBreak: {
    id: 'longBreak',
    label: '긴 휴식',
    shortLabel: '긴 휴식',
    defaultMinutes: 15,
    description: '15분 충분한 회복',
  },
};

export interface CompletedSession {
  id: string;
  mode: TimerMode;
  durationMinutes: number;
  completedAt: string; // ISO string
}

export interface DailyStats {
  date: string; // YYYY-MM-DD local date
  completedCycles: number;
  totalFocusMinutes: number;
  sessions: CompletedSession[];
}

export interface TimerPreferences {
  isMuted: boolean;
  customMinutes: number;
  notificationsEnabled: boolean;
}
