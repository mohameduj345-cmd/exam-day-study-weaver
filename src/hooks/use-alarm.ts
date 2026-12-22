import { useCallback, useEffect, useRef, useState } from "react";
import { emptyLog, markRung, nextAlarm, snoozed, type AlarmKind, type AlarmLog, type AlarmSettings } from "@/lib/alarm";
import { showDeviceNotification } from "@/lib/notify";
import { toISO } from "@/lib/planner";
import { startRinging, unlockAudio } from "@/lib/sound";

const LOG_KEY = "haneen:alarm:v1";
/** The wake-up alarm gives up after this long with nobody stopping it. */
const MAX_RING_MS = 10 * 60_000;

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

/** Rings the wake-up alarm and the bedtime reminder while the app is open. */
export function useAlarm(settings: AlarmSettings & { notify: boolean }) {
  const [ringing, setRinging] = useState<AlarmKind | null>(null);
  const latest = useRef(settings);
  latest.current = settings;
  const active = useRef<AlarmKind | null>(null);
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
      const kind = nextAlarm(latest.current, log, minutes);
      if (!kind) return;
      writeLog(markRung(log, kind));
      active.current = kind;
      setRinging(kind);
      stopSound.current = startRinging(kind);
      giveUp.current = window.setTimeout(stop, MAX_RING_MS);
      if (latest.current.notify) {
        void showDeviceNotification(
          kind === "wake" ? "منبّه الاستيقاظ" : "حان وقت النوم",
          kind === "wake" ? "استيقظ، يومك ينتظرك." : "أغلق كتبك ونم لتستيقظ نشيطاً.",
          `alarm-${kind}`,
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
    const { today, minutes } = clock();
    writeLog(snoozed(readLog(today), minutes));
    stop();
  }, [stop]);

  return { ringing, stop, snooze };
}
