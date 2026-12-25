import { useEffect, useRef, useState } from "react";
import { HeartPulse, Maximize, Pause, Play, RotateCcw, ShieldAlert, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toISO } from "@/lib/planner";
import {
  PHASE_LABEL,
  POMODORO_LIMITS,
  clampSetting,
  endAfterAway,
  formatClock,
  nextPhase,
  phaseMinutes,
  type Phase,
  type PomodoroConfig,
} from "@/lib/pomodoro";
import { playTone, unlockAudio } from "@/lib/sound";
import { EcgLine } from "./Ecg";

const STORAGE_KEY = "lahheq:pomodoro:v1";
const RADIUS = 88;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Holding the emergency button this long cancels a locked session. */
const HOLD_MS = 4000;

interface Props {
  config: PomodoroConfig;
  onConfig: (patch: Partial<PomodoroConfig>) => void;
}

function readSessions(): number {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as {
      date: string;
      sessions: number;
    } | null;
    // The count is per day.
    return saved && saved.date === toISO(new Date()) ? Number(saved.sessions) || 0 : 0;
  } catch {
    return 0;
  }
}

function leaveFullScreen() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}

const NUMBER_FIELDS = [
  { key: "focus", label: "مدة التركيز (دقيقة)" },
  { key: "short", label: "الاستراحة القصيرة (دقيقة)" },
  { key: "long", label: "الاستراحة الطويلة (دقيقة)" },
  { key: "every", label: "جلسات قبل الاستراحة الطويلة" },
] as const;

export function PomodoroView({ config, onConfig }: Props) {
  const [sessions, setSessions] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("focus");
  const [remaining, setRemaining] = useState(config.focus * 60);
  const [running, setRunning] = useState(false);
  const [leaves, setLeaves] = useState(0);
  const [fullScreen, setFullScreen] = useState(true);
  const endsAt = useRef(0);
  const leftAt = useRef<number | null>(null);
  const hold = useRef<number | undefined>(undefined);
  const locked = running && phase === "focus" && config.strict;
  const done = sessions ?? 0;

  useEffect(() => setSessions(readSessions()), []);

  useEffect(() => {
    if (sessions === null) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: toISO(new Date()), sessions }));
    } catch {
      // Counting still works for this visit.
    }
  }, [sessions]);

  const minutes = phaseMinutes(phase, config);
  // A new length applies at once to a session that is not running.
  const isRunning = useRef(running);
  isRunning.current = running;
  useEffect(() => {
    if (!isRunning.current) setRemaining(minutes * 60);
  }, [minutes]);

  function goTo(next: Phase) {
    setRunning(false);
    setPhase(next);
    setRemaining(phaseMinutes(next, config) * 60);
    leaveFullScreen();
  }

  function finish(countIt: boolean) {
    const total = phase === "focus" && countIt ? done + 1 : done;
    setSessions(total);
    goTo(nextPhase(phase, total, config.every));
  }
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // The clock follows the real end time, so a sleeping tab cannot slow it down.
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      // A locked session waits while the app is not on the screen.
      if (locked && document.hidden) return;
      const left = (endsAt.current - Date.now()) / 1000;
      if (left <= 0) {
        if (config.sound) [0, 350, 700].forEach((at) => window.setTimeout(() => playTone(880, 0.3), at));
        finishRef.current(true);
      } else {
        setRemaining(left);
      }
    };
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [running, locked, config.sound]);

  // The screen stays on for the whole session.
  useEffect(() => {
    if (!running) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (cancelled) void lock.release();
      } catch {
        // The device refused; the session still runs.
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [running]);

  // Focus lock: leaving is warned against, counted, and its time is not credited.
  useEffect(() => {
    if (!locked) return;
    const onVisibility = () => {
      if (document.hidden) {
        leftAt.current = Date.now();
      } else if (leftAt.current !== null) {
        endsAt.current = endAfterAway(endsAt.current, leftAt.current, Date.now());
        leftAt.current = null;
        setLeaves((n) => n + 1);
      }
    };
    const onFullScreen = () => setFullScreen(Boolean(document.fullscreenElement));
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullScreen);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullScreen);
      window.removeEventListener("beforeunload", onUnload);
      window.clearTimeout(hold.current);
    };
  }, [locked]);

  function enterFullScreen() {
    document.documentElement
      .requestFullscreen()
      .then(() => setFullScreen(true))
      .catch(() => setFullScreen(false));
  }

  function toggle() {
    if (running) return setRunning(false);
    unlockAudio();
    endsAt.current = Date.now() + remaining * 1000;
    leftAt.current = null;
    setLeaves(0);
    setRunning(true);
    if (phase === "focus" && config.strict) enterFullScreen();
  }

  const progress = 1 - remaining / (minutes * 60);
  const inCycle = done % config.every;
  const filled = done > 0 && inCycle === 0 && phase !== "focus" ? config.every : inCycle;

  const ring = (size: string) => (
    <div className={cn("relative mx-auto", size)}>
      <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="100" cy="100" r={RADIUS} fill="none" strokeWidth="7" className="stroke-muted" />
        <circle
          cx="100"
          cy="100"
          r={RADIUS}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          className="stroke-primary transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <HeartPulse className={cn("size-9 text-primary", running && "heart-beat")} />
        <span className="text-sm text-muted-foreground" data-testid="pomodoro-phase">
          {PHASE_LABEL[phase]}
        </span>
        <span role="timer" dir="ltr" className="text-6xl font-bold tabular-nums sm:text-7xl" data-testid="pomodoro-clock">
          {formatClock(remaining)}
        </span>
      </div>
    </div>
  );

  if (locked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="جلسة تركيز مقفلة"
        className="monitor-grid fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 overflow-y-auto bg-background p-6 text-center"
      >
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium">
          <span className="led-blink size-2 rounded-full bg-hard" />
          غرفة العمليات: الجلسة جارية
        </p>
        {ring("size-72 sm:size-96")}
        <EcgLine className="h-14 max-w-md text-primary" />
        <p className="max-w-xs text-sm text-muted-foreground">
          لا خروج قبل انتهاء الجلسة. الشاشة تبقى مضيئة، والوقت الذي تقضيه خارج حنين لا يُحسب.
        </p>
        {leaves > 0 && (
          <p role="status" className="rounded-xl border border-hard bg-hard-soft px-4 py-2 text-sm font-medium text-hard" data-testid="pomodoro-leaves">
            خرجت من الجلسة {leaves === 1 ? "مرة واحدة" : `${leaves} مرات`}. أُضيف وقت غيابك إلى الجلسة.
          </p>
        )}
        {!fullScreen && (
          <Button variant="outline" className="h-11" onClick={enterFullScreen}>
            <Maximize />
            عُد إلى ملء الشاشة
          </Button>
        )}
        <button
          type="button"
          onPointerDown={() => {
            hold.current = window.setTimeout(() => goTo("focus"), HOLD_MS);
          }}
          onPointerUp={() => window.clearTimeout(hold.current)}
          onPointerLeave={() => window.clearTimeout(hold.current)}
          onContextMenu={(e) => e.preventDefault()}
          className="mt-2 inline-flex cursor-pointer touch-none items-center gap-1.5 rounded-full px-4 py-2 text-xs text-muted-foreground select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          <ShieldAlert className="size-4" />
          للطوارئ فقط: اضغط مطوّلاً 4 ثوانٍ لإلغاء الجلسة دون احتسابها
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section
        aria-labelledby="pomodoro-title"
        className="monitor-grid monitor-scan rounded-2xl border border-border bg-card p-5 text-center shadow-paper sm:p-8"
      >
        <h2 id="pomodoro-title" className="font-display text-3xl font-bold text-primary">
          جلسات بومودورو
        </h2>
        <div className="mt-5">{ring("size-72 sm:size-96")}</div>
        <EcgLine className="mx-auto mt-3 h-12 max-w-md text-primary" />
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button onClick={toggle} className="h-14 min-w-36 text-lg">
            {running ? <Pause /> : <Play />}
            {running ? "إيقاف مؤقت" : phase === "focus" ? "ابدأ الجلسة" : "ابدأ الاستراحة"}
          </Button>
          <Button variant="outline" className="h-14" onClick={() => goTo(phase)}>
            <RotateCcw />
            إعادة
          </Button>
          <Button variant="outline" className="h-14" onClick={() => finish(false)}>
            <SkipForward />
            تخطَّ
          </Button>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">جلسات التركيز المكتملة اليوم</p>
        <p className="text-4xl font-bold" data-testid="pomodoro-sessions">
          {done}
        </p>
        <div className="mt-2 flex justify-center gap-1.5" aria-hidden="true">
          {Array.from({ length: config.every }, (_, i) => (
            <span key={i} className={cn("h-1.5 w-8 rounded-full", i < filled ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
      </section>

      <section aria-labelledby="pomodoro-settings" className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <h2 id="pomodoro-settings" className="text-lg font-bold">
          إعدادات البومودورو
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {NUMBER_FIELDS.map(({ key, label }) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`pomodoro-${key}`}>{label}</Label>
              <Input
                id={`pomodoro-${key}`}
                type="number"
                inputMode="numeric"
                min={POMODORO_LIMITS[key][0]}
                max={POMODORO_LIMITS[key][1]}
                disabled={running}
                defaultValue={config[key]}
                key={config[key]}
                onBlur={(e) => onConfig({ [key]: clampSetting(key, Number(e.target.value)) })}
                className="h-12 bg-background text-lg"
              />
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div>
              <Label htmlFor="pomodoro-strict" className="font-bold">
                قفل التركيز
              </Label>
              <p className="text-sm text-muted-foreground">
                جلسة التركيز تملأ الشاشة بلا إيقاف ولا تخطٍّ حتى تنتهي، والخروج من حنين لا يُحسب من وقتها.
              </p>
            </div>
            <Switch id="pomodoro-strict" dir="ltr" disabled={running} checked={config.strict} onCheckedChange={(strict) => onConfig({ strict })} />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <Label htmlFor="pomodoro-sound" className="font-bold">
              صوت عند انتهاء الجلسة
            </Label>
            <Switch id="pomodoro-sound" dir="ltr" checked={config.sound} onCheckedChange={(sound) => onConfig({ sound })} />
          </div>
        </div>
        <p className="mt-4 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
          الشاشة تبقى مضيئة طوال الجلسة. حنين موقع، فلا يستطيع منع الهاتف نفسه من فتح تطبيق آخر؛ لذلك يقفل
          شاشته، ويحذّرك عند الخروج، ولا يحتسب وقت غيابك.
        </p>
      </section>
    </div>
  );
}
