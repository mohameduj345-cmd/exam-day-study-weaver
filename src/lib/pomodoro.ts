// Pomodoro rules: focus, short break, and a long break after every 4th focus session.

export type Phase = "focus" | "break" | "long";

export const PHASE_LABEL: Record<Phase, string> = {
  focus: "تركيز",
  break: "استراحة قصيرة",
  long: "استراحة طويلة",
};

export const SESSIONS_BEFORE_LONG_BREAK = 4;

/** Minutes of each phase for a chosen focus length (25 or 50). */
export function phaseMinutes(phase: Phase, focusMinutes: number): number {
  if (phase === "focus") return focusMinutes;
  if (phase === "break") return focusMinutes / 5;
  return (focusMinutes / 5) * 3;
}

/** The phase that follows. `focusDone` counts finished focus sessions, the one just ended included. */
export function nextPhase(current: Phase, focusDone: number): Phase {
  if (current !== "focus") return "focus";
  return focusDone > 0 && focusDone % SESSIONS_BEFORE_LONG_BREAK === 0 ? "long" : "break";
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
