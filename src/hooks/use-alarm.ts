import { useCallback, useEffect, useRef, useState } from "react";
import {
  emptyLog,
  markExtraRung,
  markRung,
  nextAlarm,
  nextExtraAlarm,
  snoozed,
  snoozedExtra,
  type AlarmLog,
  type AlarmSettings,
} from "@/lib/alarm";
import { showDeviceNotification } from "@/lib/notify";
import { toISO } from "@/lib/planner";
import { startRinging, unlockAudio } from "@/lib/sound";

const LOG_KEY = "haneen:alarm:v1";
/** An alarm gives up after this long with nobody stopping it. */
const MAX_RING_MS = 10 * 60_000;

/** The alarm on the screen right now. */
export interface Ringing {
  kind: "wake" | "bed" | "extra";
  /** Set for the user's own alarms. */
  id: string | null;
  label: string;
  time: string;
}

function readLog(today: string): AlarmLog {
  try {
    const saved = JSON.parse(window.localStorage.getItem(LOG_KEY) ?? "null") as AlarmLog | null;
    return saved && saved.date === today ? { ...emptyLog(today), ...saved } : emptyLog(today);
  } catch {
    return emptyLog(today);
  }
}

function writeLog(log: AlarmLog) {
  try {
    window.localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    // Without storage the alarm may ring again after a reload.
  }
}

function clock() {
  const now = new Date();
  return { today: toISO(now), minutes: now.getHours() * 60 + now.getMinutes() };
}

/** Rings the wake-up alarm, the bedtime reminder and the user's alarms while the app is open. */
export function useAlarm(settings: AlarmSettings & { notify: boolean }) {
  const [ringing, setRinging] = useState<Ringing | null>(null);
  const latest = useRef(settings);
  latest.current = settings;
  const active = useRef<Ringing | null>(null);
  const stopSound = useRef<(() => void) | null>(null);
  const giveUp = useRef<number | undefined>(undefined);

  const stop = useCallback(() => {
    stopSound.current?.();
    stopSound.current = null;
    window.clearTimeout(giveUp.current);
    active.current = null;
    setRinging(null);
  }, []);

  useEffect(() => {
    const check = () => {
      if (active.current) return;
      const { today, minutes } = clock();
      const log = readLog(today);
      const s = latest.current;
      const kind = nextAlarm(s, log, minutes);
      const extra = kind ? null : nextExtraAlarm(s.alarms, log, minutes);
      let ring: Ringing;
      if (kind) {
        writeLog(markRung(log, kind));
        ring =
          kind === "wake"
            ? { kind, id: null, label: "منبّه الاستيقاظ", time: s.wakeTime }
            : { kind, id: null, label: "حان وقت النوم", time: s.bedTime };
      } else if (extra) {
        writeLog(markExtraRung(log, extra.id));
        ring = { kind: "extra", id: extra.id, label: extra.label, time: extra.time };
      } else {
        return;
      }
      active.current = ring;
      setRinging(ring);
      stopSound.current = startRinging(ring.kind === "bed" ? "bed" : "wake");
      giveUp.current = window.setTimeout(stop, MAX_RING_MS);
      if (s.notify) {
        void showDeviceNotification(
          ring.label,
          ring.kind === "wake"
            ? "استيقظ، يومك ينتظرك."
            : ring.kind === "bed"
              ? "أغلق كتبك ونم لتستيقظ نشيطاً."
              : "حان الوقت الذي حدّدته.",
          `alarm-${ring.id ?? ring.kind}`,
        );
      }
    };
    window.addEventListener("pointerdown", unlockAudio);
    const first = window.setTimeout(check, 1000);
    const timer = window.setInterval(check, 5000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      stop();
    };
  }, [stop]);

  const snooze = useCallback(() => {
    const ring = active.current;
    const { today, minutes } = clock();
    const log = readLog(today);
    if (ring?.kind === "extra" && ring.id) writeLog(snoozedExtra(log, ring.id, minutes));
    else writeLog(snoozed(log, minutes));
    stop();
  }, [stop]);

  return { ringing, stop, snooze };
}
