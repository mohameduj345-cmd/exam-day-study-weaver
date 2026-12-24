// Pure rules of the wake-up alarm, the bedtime reminder and the user's other alarms.
import { toMinutes } from "./reminders";

export type AlarmKind = "wake" | "bed";

/** An alarm the user added, such as "study" or "medicine". */
export interface ExtraAlarm {
  id: string;
  label: string;
  time: string;
  on: boolean;
}

export interface AlarmSettings {
  wakeOn: boolean;
  wakeTime: string;
  bedOn: boolean;
  bedTime: string;
  alarms: ExtraAlarm[];
}

/** What already rang on one day, so nothing rings twice. */
export interface AlarmLog {
  date: string;
  wake: boolean;
  bed: boolean;
  /** Minute of the day the snoozed wake-up alarm rings again. */
  snoozeUntil: number | null;
  /** Ids of the user's alarms that rang today. */
  extra: string[];
  /** Minute of the day each snoozed alarm of the user rings again. */
  extraSnooze: Record<string, number>;
}

/** A wake-up alarm missed by more than this many minutes stays silent. */
export const WAKE_GRACE = 10;
export const BED_GRACE = 30;
export const SNOOZE_MINUTES = 5;

export function emptyLog(date: string): AlarmLog {
  return { date, wake: false, bed: false, snoozeUntil: null, extra: [], extraSnooze: {} };
}

function due(at: number | null | undefined, now: number, grace: number): boolean {
  return at !== null && at !== undefined && now >= at && now - at <= grace;
}

/** The alarm that must ring at this minute of the day, if any. */
export function nextAlarm(settings: AlarmSettings, log: AlarmLog, now: number): AlarmKind | null {
  if (settings.wakeOn) {
    if (!log.wake && due(toMinutes(settings.wakeTime), now, WAKE_GRACE)) return "wake";
    if (due(log.snoozeUntil, now, WAKE_GRACE)) return "wake";
  }
  if (settings.bedOn && !log.bed && due(toMinutes(settings.bedTime), now, BED_GRACE)) return "bed";
  return null;
}

/** The first of the user's own alarms that must ring at this minute, if any. */
export function nextExtraAlarm(alarms: ExtraAlarm[], log: AlarmLog, now: number): ExtraAlarm | null {
  for (const alarm of alarms) {
    if (!alarm.on) continue;
    if (!log.extra.includes(alarm.id) && due(toMinutes(alarm.time), now, WAKE_GRACE)) return alarm;
    if (due(log.extraSnooze[alarm.id], now, WAKE_GRACE)) return alarm;
  }
  return null;
}

export function markRung(log: AlarmLog, kind: AlarmKind): AlarmLog {
  return kind === "wake" ? { ...log, wake: true, snoozeUntil: null } : { ...log, bed: true };
}

export function markExtraRung(log: AlarmLog, id: string): AlarmLog {
  const { [id]: _gone, ...extraSnooze } = log.extraSnooze;
  return { ...log, extra: log.extra.includes(id) ? log.extra : [...log.extra, id], extraSnooze };
}

export function snoozed(log: AlarmLog, now: number): AlarmLog {
  return { ...log, snoozeUntil: now + SNOOZE_MINUTES };
}

export function snoozedExtra(log: AlarmLog, id: string, now: number): AlarmLog {
  return { ...log, extraSnooze: { ...log.extraSnooze, [id]: now + SNOOZE_MINUTES } };
}

/** Minutes of sleep between bedtime and the wake-up alarm, across midnight. */
export function sleepMinutes(bedTime: string, wakeTime: string): number | null {
  const bed = toMinutes(bedTime);
  const wake = toMinutes(wakeTime);
  if (bed === null || wake === null) return null;
  return (wake - bed + 24 * 60) % (24 * 60);
}

export function sleepLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h === 1 ? "ساعة" : h === 2 ? "ساعتان" : h <= 10 ? `${h} ساعات` : `${h} ساعة`;
  if (h === 0) return `${m} دقيقة`;
  return m === 0 ? hours : `${hours} و${m} دقيقة`;
}
