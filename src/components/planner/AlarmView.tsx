import { useEffect, useRef, useState } from "react";
import { AlarmClock, BedDouble, Moon, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Settings } from "@/hooks/use-planner";
import { sleepLabel, sleepMinutes } from "@/lib/alarm";
import { formatClockTime } from "@/lib/prayer";
import { startRinging } from "@/lib/sound";
import { EcgLine } from "./Ecg";

interface Props {
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
}

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

const two = (n: number) => String(n).padStart(2, "0");

export function AlarmView({ settings, onSettings }: Props) {
  const now = useNow();
  const [night, setNight] = useState(false);
  const [lockFailed, setLockFailed] = useState(false);
  const [testing, setTesting] = useState(false);
  const stopTest = useRef<(() => void) | null>(null);
  const sleep = sleepMinutes(settings.bedTime, settings.wakeTime);
  const time = `${two(now.getHours())}:${two(now.getMinutes())}`;

  useEffect(() => () => stopTest.current?.(), []);

  // Night mode keeps the screen on, so the alarm can ring in the morning.
  useEffect(() => {
    if (!night) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (cancelled) void lock.release();
        else setLockFailed(false);
      } catch {
        setLockFailed(true);
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [night]);

  function test() {
    stopTest.current?.();
    setTesting(true);
    const stop = startRinging("wake");
    const timer = window.setTimeout(() => {
      stop();
      setTesting(false);
    }, 3000);
    stopTest.current = () => {
      window.clearTimeout(timer);
      stop();
    };
  }

  if (night) {
    return (
      <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-black p-6 text-center">
        <Moon className="size-8 text-muted-foreground" />
        <p className="text-7xl font-bold text-muted-foreground tabular-nums" dir="ltr" data-testid="night-clock">
          {time}
        </p>
        <p className="text-sm text-muted-foreground">
          {settings.wakeOn
            ? `المنبّه سيرنّ ${formatClockTime(settings.wakeTime)}. اترك الهاتف على الشاحن والصوت مرتفعاً.`
            : "منبّه الاستيقاظ غير مفعّل."}
        </p>
        {lockFailed && (
          <p className="max-w-xs text-xs text-muted-foreground">
            جهازك لم يسمح بإبقاء الشاشة مضيئة. أوقف قفل الشاشة التلقائي من إعدادات الهاتف هذه الليلة.
          </p>
        )}
        <Button variant="outline" className="h-12" onClick={() => setNight(false)}>
          إنهاء الوضع الليلي
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="monitor-grid overflow-hidden rounded-2xl border border-border bg-card text-center shadow-paper">
        <p className="pt-6 text-7xl font-bold tabular-nums sm:text-8xl" dir="ltr" data-testid="alarm-clock">
          {time}
          <span className="text-3xl text-muted-foreground">:{two(now.getSeconds())}</span>
        </p>
        <EcgLine className="mt-2 h-12 text-primary" />
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <AlarmClock className="size-7 text-primary" />
          <div>
            <Label htmlFor="wake-on" className="text-lg font-bold">
              منبّه الاستيقاظ
            </Label>
            <p className="text-sm text-muted-foreground" data-testid="wake-state">
              {settings.wakeOn ? `يرنّ كل يوم ${formatClockTime(settings.wakeTime)}` : "متوقف"}
            </p>
          </div>
          <Switch id="wake-on" dir="ltr" checked={settings.wakeOn} onCheckedChange={(wakeOn) => onSettings({ wakeOn })} />
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="wake-time">وقت الاستيقاظ</Label>
            <Input
              id="wake-time"
              type="time"
              value={settings.wakeTime}
              onChange={(e) => e.target.value && onSettings({ wakeTime: e.target.value })}
              className="h-12 w-40 bg-background text-lg"
            />
          </div>
          <Button variant="outline" className="h-12" onClick={test} disabled={testing}>
            <Volume2 />
            {testing ? "يرنّ الآن…" : "جرّب صوت المنبّه"}
          </Button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <BedDouble className="size-7 text-primary" />
          <div>
            <Label htmlFor="bed-on" className="text-lg font-bold">
              تذكير وقت النوم
            </Label>
            <p className="text-sm text-muted-foreground" data-testid="bed-state">
              {settings.bedOn ? `يذكّرك كل ليلة ${formatClockTime(settings.bedTime)}` : "متوقف"}
            </p>
          </div>
          <Switch id="bed-on" dir="ltr" checked={settings.bedOn} onCheckedChange={(bedOn) => onSettings({ bedOn })} />
        </div>
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="bed-time">وقت النوم</Label>
          <Input
            id="bed-time"
            type="time"
            value={settings.bedTime}
            onChange={(e) => e.target.value && onSettings({ bedTime: e.target.value })}
            className="h-12 w-40 bg-background text-lg"
          />
        </div>
        {sleep !== null && (
          <p className="mt-4 rounded-xl bg-muted p-3 text-sm" data-testid="sleep-length">
            بين النوم والاستيقاظ: <strong>{sleepLabel(sleep)}</strong>
            {sleep < 7 * 60 && " — أقل من 7 ساعات، حاول أن تنام أبكر."}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <h2 className="text-lg font-bold">قبل أن تنام</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          المنبّه يرنّ ما دام حنين مفتوحاً على الشاشة. شغّل الوضع الليلي ليبقي الشاشة مضيئة بإضاءة خافتة
          حتى الصباح، واترك الهاتف على الشاحن وصوته مرتفعاً.
        </p>
        <Button className="mt-4 h-12" onClick={() => setNight(true)}>
          <Moon />
          ابدأ الوضع الليلي
        </Button>
      </section>
    </div>
  );
}
