import { describe, expect, it } from "vitest";
import { emptyLog, markExtraRung, nextExtraAlarm, snoozedExtra, type ExtraAlarm } from "@/lib/alarm";
import { habitStreak } from "@/lib/habits";
import { addDays } from "@/lib/planner";
import { PORTIONS, SURAH_VERSES } from "@/lib/quran-index";
import { portionFor, portionVerses, weekProgress, wirdDay } from "@/lib/quran";

describe("the weekly reading of the Quran", () => {
  it("cuts the whole Quran into 35 readings with no gap and no repeat", () => {
    expect(PORTIONS).toHaveLength(35);
    expect(PORTIONS[0]?.slice(0, 2)).toEqual([1, 1]);
    expect(PORTIONS[34]?.slice(2)).toEqual([114, 6]);
    const quran = SURAH_VERSES.map((n) => Array.from({ length: n }, () => "x"));
    const read = PORTIONS.reduce(
      (n, [fromSurah, fromVerse, toSurah, toVerse], index) =>
        n + portionVerses(quran, { index, fromSurah, fromVerse, toSurah, toVerse }).length,
      0,
    );
    expect(read).toBe(6236);
    for (let i = 1; i < PORTIONS.length; i += 1) {
      const [, , s, v] = PORTIONS[i - 1] ?? [0, 0, 0, 0];
      const [ns, nv] = PORTIONS[i] ?? [0, 0, 0, 0];
      const endsSurah = v === SURAH_VERSES[s - 1];
      expect([ns, nv]).toEqual(endsSurah ? [s + 1, 1] : [s, v + 1]);
    }
  });

  it("starts on Saturday with Fajr and finishes on Friday with Isha", () => {
    // 2026-12-26 is a Saturday, 2027-01-01 the Friday after it.
    expect(wirdDay("2026-12-26")).toBe(0);
    expect(portionFor("2026-12-26", "fajr")?.index).toBe(0);
    expect(portionFor("2026-12-26", "isha")?.index).toBe(4);
    expect(portionFor("2027-01-01", "isha")?.index).toBe(34);
    expect(portionFor("2027-01-02", "fajr")?.index).toBe(0);
    expect(portionFor("2026-12-26", "sunrise")).toBeNull();
  });

  it("counts the readings ticked since Saturday", () => {
    const log = { "2026-12-25": ["fajr"], "2026-12-26": ["fajr", "dhuhr"], "2026-12-27": ["asr"] };
    expect(weekProgress(log, "2026-12-27", addDays)).toBe(3);
  });
});

describe("the user's own alarms", () => {
  const alarms: ExtraAlarm[] = [
    { id: "a", label: "مذاكرة", time: "16:00", on: true },
    { id: "b", label: "دواء", time: "16:00", on: false },
  ];

  it("rings each alarm that is on once, at its time", () => {
    const log = emptyLog("2026-12-24");
    expect(nextExtraAlarm(alarms, log, 15 * 60 + 59)).toBeNull();
    expect(nextExtraAlarm(alarms, log, 16 * 60)?.id).toBe("a");
    expect(nextExtraAlarm(alarms, markExtraRung(log, "a"), 16 * 60 + 1)).toBeNull();
  });

  it("rings again five minutes after a snooze", () => {
    const log = snoozedExtra(markExtraRung(emptyLog("2026-12-24"), "a"), "a", 16 * 60);
    expect(nextExtraAlarm(alarms, log, 16 * 60 + 4)).toBeNull();
    expect(nextExtraAlarm(alarms, log, 16 * 60 + 5)?.id).toBe("a");
  });
});

describe("daily habits", () => {
  it("counts the days in a row a habit was done", () => {
    const log = { "2026-12-22": ["run"], "2026-12-23": ["run"], "2026-12-24": ["run"] };
    expect(habitStreak(log, "run", "2026-12-24")).toBe(3);
    // Today not ticked yet: the run of days up to yesterday still shows.
    expect(habitStreak(log, "run", "2026-12-25")).toBe(3);
    expect(habitStreak(log, "run", "2026-12-26")).toBe(0);
  });
});
