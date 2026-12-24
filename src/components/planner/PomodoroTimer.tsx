import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toISO } from "@/lib/planner";
import {
  DEFAULT_POMODORO,
  PHASE_LABEL,
  formatClock,
  nextPhase,
  phaseMinutes,
  type Phase,
} from "@/lib/pomodoro";

const STORAGE_KEY = "lahheq:pomodoro:v1";
const FOCUS_OPTIONS = [25, 50];
const SESSIONS_BEFORE_LONG_BREAK = DEFAULT_POMODORO.every;
/** Breaks follow the focus length: a fifth of it, and three fifths for the long one. */
const configFor = (focus: number) => ({ ...DEFAULT_POMODORO, focus, short: focus / 5, long: (focus / 5) * 3 });
const RADIUS = 86;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface Saved {
  date: string;
  sessions: number;
  focusMinutes: number;
}

function readSaved(): Saved {
  const fresh: Saved = { date: toISO(new Date()), sessions: 0, focusMinutes: 25 };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const saved = JSON.parse(raw) as Saved;
    const focusMinutes = FOCUS_OPTIONS.includes(saved.focusMinutes) ? saved.focusMinutes : 25;
    // The count is per day.
    return saved.date === fresh.date
      ? { ...fresh, sessions: Number(saved.sessions) || 0, focusMinutes }
      : { ...fresh, focusMinutes };
  } catch {
    return fresh;
  }
}

function chime() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((at) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.3);
    });
    window.setTimeout(() => void ctx.close(), 1500);
  } catch {
    // No sound available; the screen still shows the session ended.
  }
}

export function PomodoroTimer() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [phase, setPhase] = useState<Phase>("focus");
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const endsAt = useRef(0);

  useEffect(() => {
    const initial = readSaved();
    setSaved(initial);
    setRemaining(initial.focusMinutes * 60);
  }, []);

  useEffect(() => {
    if (!saved) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Counting still works for this visit.
    }
  }, [saved]);

  const focusMinutes = saved?.focusMinutes ?? 25;
  const sessions = saved?.sessions ?? 0;

  const goTo = useCallback((next: Phase, minutes: number) => {
    setRunning(false);
    setPhase(next);
    setRemaining(phaseMinutes(next, configFor(minutes)) * 60);
  }, []);

  const finish = useCallback(
    (countIt: boolean) => {
      const today = toISO(new Date());
      const base = saved && saved.date === today ? saved.sessions : 0;
      const done = phase === "focus" && countIt ? base + 1 : base;
      if (saved) setSaved({ ...saved, date: today, sessions: done });
      goTo(nextPhase(phase, done), focusMinutes);
    },
    [saved, phase, focusMinutes, goTo],
  );

  // The clock follows the real end time, so a sleeping tab cannot slow it down.
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const left = (endsAt.current - Date.now()) / 1000;
      if (left <= 0) {
        chime();
        finish(true);
      } else {
        setRemaining(left);
      }
    };
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [running, finish]);

  function toggle() {
    if (!running) endsAt.current = Date.now() + remaining * 1000;
    setRunning(!running);
  }

  function chooseFocus(minutes: number) {
    if (saved) setSaved({ ...saved, focusMinutes: minutes });
    goTo("focus", minutes);
  }

  const total = phaseMinutes(phase, configFor(focusMinutes)) * 60;
  const progress = 1 - remaining / total;
  const inCycle = sessions % SESSIONS_BEFORE_LONG_BREAK;
  const filled = sessions > 0 && inCycle === 0 && phase !== "focus" ? SESSIONS_BEFORE_LONG_BREAK : inCycle;

  return (
    <section
      aria-labelledby="pomodoro-title"
      className="rounded-2xl border border-border bg-card p-5 shadow-paper sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="pomodoro-title" className="text-lg font-bold">
          جلسات بومودورو
        </h2>
        <div role="group" aria-label="مدة التركيز" className="flex gap-1 rounded-full bg-muted p-1">
          {FOCUS_OPTIONS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              aria-pressed={focusMinutes === minutes}
              onClick={() => chooseFocus(minutes)}
              className={cn(
                "h-9 cursor-pointer rounded-full px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                focusMinutes === minutes
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {minutes} دقيقة
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="relative mx-auto size-52">
          <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden="true">
            <circle cx="100" cy="100" r={RADIUS} fill="none" strokeWidth="10" className="stroke-muted" />
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              className="stroke-primary transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm text-muted-foreground" data-testid="pomodoro-phase">
              {PHASE_LABEL[phase]}
            </span>
            <span
              role="timer"
              dir="ltr"
              className="text-5xl font-bold tabular-nums"
              data-testid="pomodoro-clock"
            >
              {formatClock(remaining)}
            </span>
          </div>
        </div>

        <div className="space-y-4 text-center sm:text-start">
          <div>
            <p className="text-sm text-muted-foreground">جلسات التركيز المكتملة اليوم</p>
            <p className="text-3xl font-bold" data-testid="pomodoro-sessions">
              {sessions}
            </p>
            <div className="mt-2 flex justify-center gap-1.5 sm:justify-start" aria-hidden="true">
              {Array.from({ length: SESSIONS_BEFORE_LONG_BREAK }, (_, i) => (
                <span
                  key={i}
                  className={cn("h-1.5 w-8 rounded-full", i < filled ? "bg-primary" : "bg-muted")}
                />
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              بعد كل 4 جلسات تركيز تأخذ استراحة طويلة.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button onClick={toggle} className="h-11 min-w-28 text-base">
              {running ? <Pause /> : <Play />}
              {running ? "إيقاف مؤقت" : "ابدأ"}
            </Button>
            <Button variant="outline" className="h-11" onClick={() => goTo(phase, focusMinutes)}>
              <RotateCcw />
              إعادة
            </Button>
            <Button variant="outline" className="h-11" onClick={() => finish(false)}>
              <SkipForward />
              تخطَّ
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
