import { describe, expect, it } from "vitest";
import { emptyLog, markRung, nextAlarm, sleepMinutes, snoozed, type AlarmSettings } from "@/lib/alarm";

const settings: AlarmSettings = { wakeOn: true, wakeTime: "06:00", bedOn: true, bedTime: "22:30", alarms: [] };
const log = emptyLog("2026-12-22");

describe("wake-up alarm", () => {
  it("rings at the set time and not before it", () => {
    expect(nextAlarm(settings, log, 5 * 60 + 59)).toBeNull();
    expect(nextAlarm(settings, log, 6 * 60)).toBe("wake");
  });

  it("stays silent when switched off or when the time passed long ago", () => {
    expect(nextAlarm({ ...settings, wakeOn: false }, log, 6 * 60)).toBeNull();
    expect(nextAlarm(settings, log, 9 * 60)).toBeNull();
  });

  it("rings once a day, and again five minutes after a snooze", () => {
    const rung = markRung(log, "wake");
    expect(nextAlarm(settings, rung, 6 * 60 + 1)).toBeNull();
    const later = snoozed(rung, 6 * 60 + 1);
    expect(nextAlarm(settings, later, 6 * 60 + 5)).toBeNull();
    expect(nextAlarm(settings, later, 6 * 60 + 6)).toBe("wake");
  });
});

describe("bedtime reminder", () => {
  it("comes at bedtime, once", () => {
    expect(nextAlarm(settings, log, 22 * 60 + 29)).toBeNull();
    expect(nextAlarm(settings, log, 22 * 60 + 30)).toBe("bed");
    expect(nextAlarm(settings, markRung(log, "bed"), 22 * 60 + 31)).toBeNull();
  });

  it("counts the sleep until the wake-up alarm across midnight", () => {
    expect(sleepMinutes("22:30", "06:00")).toBe(450);
  });
});
