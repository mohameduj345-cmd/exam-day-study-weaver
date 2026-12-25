// Pomodoro rules: focus, short break, and a long break after every few focus sessions.

export type Phase = "focus" | "break" | "long";

export const PHASE_LABEL: Record<Phase, string> = {
  focus: "تركيز",
  break: "استراحة قصيرة",
  long: "استراحة طويلة",
};

/** The user's own Pomodoro settings. */
export interface PomodoroConfig {
  /** Minutes of each phase. */
  focus: number;
  short: number;
  long: number;
  /** Focus sessions before a long break. */
  every: number;
  /** Focus lock: the session covers the screen and cannot be paused or skipped. */
  strict: boolean;
  sound: boolean;
}

export const DEFAULT_POMODORO: PomodoroConfig = {
  focus: 25,
  short: 5,
  long: 15,
  every: 4,
  strict: true,
  sound: true,
};

export const POMODORO_LIMITS = {
  focus: [5, 180],
  short: [1, 60],
  long: [5, 90],
  every: [2, 8],
} as const;

/** Keeps a typed number inside the allowed range of a setting. */
export function clampSetting(key: keyof typeof POMODORO_LIMITS, value: number): number {
  const [min, max] = POMODORO_LIMITS[key];
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function phaseMinutes(phase: Phase, config: PomodoroConfig): number {
  if (phase === "focus") return config.focus;
  return phase === "break" ? config.short : config.long;
}

/** The phase that follows. `focusDone` counts finished focus sessions, the one just ended included. */
export function nextPhase(current: Phase, focusDone: number, every = 4): Phase {
  if (current !== "focus") return "focus";
  return focusDone > 0 && focusDone % every === 0 ? "long" : "break";
}

/** A locked session does not count time spent outside the app: the end moves by the time away. */
export function endAfterAway(endsAt: number, leftAt: number, backAt: number): number {
  return endsAt + Math.max(0, backAt - leftAt);
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
