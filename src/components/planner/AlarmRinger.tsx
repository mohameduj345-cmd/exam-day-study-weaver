import { AlarmClock, BedDouble, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAlarm } from "@/hooks/use-alarm";
import type { Settings } from "@/hooks/use-planner";
import { sleepLabel, sleepMinutes, SNOOZE_MINUTES } from "@/lib/alarm";
import { formatClockTime } from "@/lib/prayer";
import { EcgLine } from "./Ecg";

/** Covers the screen while an alarm or the bedtime reminder rings. */
export function AlarmRinger({ settings }: { settings: Settings }) {
  const { ringing, stop, snooze } = useAlarm(settings);
  if (!ringing) return null;
  const { kind } = ringing;
  const sleep = settings.wakeOn ? sleepMinutes(settings.bedTime, settings.wakeTime) : null;
  const Icon = kind === "wake" ? AlarmClock : kind === "bed" ? BedDouble : BellRing;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-title"
      className="monitor-grid fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-background p-6 text-center"
    >
      <span className="pulse-ring flex size-28 items-center justify-center rounded-full border border-primary/50 bg-card">
        <Icon className={kind === "bed" ? "size-14 text-primary" : "heart-beat size-14 text-primary"} />
      </span>
      <p className="text-6xl font-bold tabular-nums" dir="ltr">
        {formatClockTime(ringing.time)}
      </p>
      <EcgLine className="h-12 max-w-sm text-primary" />
      <div>
        <h2 id="alarm-title" className="font-display text-4xl font-bold text-primary">
          {kind === "wake" ? "استيقظ يا دكتور" : ringing.label}
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-muted-foreground">
          {kind === "wake"
            ? "مرضاك في المستقبل ينتظرون جرّاحاً أنهى دروسه اليوم."
            : kind === "extra"
              ? "هذا المنبّه الذي ضبطته بنفسك."
              : sleep !== null
                ? `إن نمت الآن ستنام ${sleepLabel(sleep)} قبل منبّه الاستيقاظ.`
                : "أغلق كتبك ونم لتستيقظ نشيطاً."}
        </p>
      </div>
      <div className="grid w-full max-w-xs gap-3">
        <Button className="h-14 text-lg" onClick={stop}>
          {kind === "bed" ? "حاضر، سأنام" : "أوقف المنبّه"}
        </Button>
        {kind !== "bed" && (
          <Button variant="outline" className="h-12" onClick={snooze}>
            غفوة {SNOOZE_MINUTES} دقائق
          </Button>
        )}
      </div>
    </div>
  );
}
