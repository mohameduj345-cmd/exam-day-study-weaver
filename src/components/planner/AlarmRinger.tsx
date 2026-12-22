import { AlarmClock, BedDouble } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAlarm } from "@/hooks/use-alarm";
import type { Settings } from "@/hooks/use-planner";
import { sleepLabel, sleepMinutes, SNOOZE_MINUTES } from "@/lib/alarm";
import { formatClockTime } from "@/lib/prayer";

/** Covers the screen while the wake-up alarm or the bedtime reminder rings. */
export function AlarmRinger({ settings }: { settings: Settings }) {
  const { ringing, stop, snooze } = useAlarm(settings);
  if (!ringing) return null;
  const wake = ringing === "wake";
  const sleep = settings.wakeOn ? sleepMinutes(settings.bedTime, settings.wakeTime) : null;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-title"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background p-6 text-center"
    >
      <span className="pulse-ring flex size-28 items-center justify-center rounded-full border border-primary/50 bg-card">
        {wake ? <AlarmClock className="heart-beat size-14 text-primary" /> : <BedDouble className="size-14 text-primary" />}
      </span>
      <p className="text-6xl font-bold tabular-nums" dir="ltr">
        {formatClockTime(wake ? settings.wakeTime : settings.bedTime)}
      </p>
      <div>
        <h2 id="alarm-title" className="font-display text-4xl font-bold text-primary">
          {wake ? "استيقظ يا دكتور" : "حان وقت النوم"}
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-muted-foreground">
          {wake
            ? "مرضاك في المستقبل ينتظرون جرّاحاً أنهى دروسه اليوم."
            : sleep !== null
              ? `إن نمت الآن ستنام ${sleepLabel(sleep)} قبل منبّه الاستيقاظ.`
              : "أغلق كتبك ونم لتستيقظ نشيطاً."}
        </p>
      </div>
      <div className="grid w-full max-w-xs gap-3">
        <Button className="h-14 text-lg" onClick={stop}>
          {wake ? "أوقف المنبّه" : "حاضر، سأنام"}
        </Button>
        {wake && (
          <Button variant="outline" className="h-12" onClick={snooze}>
            غفوة {SNOOZE_MINUTES} دقائق
          </Button>
        )}
      </div>
    </div>
  );
}
