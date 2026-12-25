import { describe, expect, it } from "vitest";
import {
  DEFAULT_POMODORO,
  clampSetting,
  endAfterAway,
  formatClock,
  nextPhase,
  phaseMinutes,
} from "@/lib/pomodoro";

describe("pomodoro sessions", () => {
  it("starts with 25 minutes of focus, 5 of break and 15 of long break", () => {
    expect(phaseMinutes("focus", DEFAULT_POMODORO)).toBe(25);
    expect(phaseMinutes("break", DEFAULT_POMODORO)).toBe(5);
    expect(phaseMinutes("long", DEFAULT_POMODORO)).toBe(15);
  });

  it("follows the lengths the user set", () => {
    const mine = { ...DEFAULT_POMODORO, focus: 50, short: 10, long: 30 };
    expect(phaseMinutes("focus", mine)).toBe(50);
    expect(phaseMinutes("break", mine)).toBe(10);
    expect(phaseMinutes("long", mine)).toBe(30);
  });

  it("gives a short break after a focus session and a long one after the fourth", () => {
    expect(nextPhase("focus", 1)).toBe("break");
    expect(nextPhase("focus", 3)).toBe("break");
    expect(nextPhase("focus", 4)).toBe("long");
    expect(nextPhase("focus", 8)).toBe("long");
  });

  it("gives the long break after the number of sessions the user chose", () => {
    expect(nextPhase("focus", 2, 2)).toBe("long");
    expect(nextPhase("focus", 3, 2)).toBe("break");
  });

  it("returns to focus after any break", () => {
    expect(nextPhase("break", 1)).toBe("focus");
    expect(nextPhase("long", 4)).toBe("focus");
  });

  it("keeps typed settings inside their limits", () => {
    expect(clampSetting("focus", 0)).toBe(5);
    expect(clampSetting("focus", 999)).toBe(180);
    expect(clampSetting("short", 7.4)).toBe(7);
  });

  it("shows the remaining time as minutes and seconds", () => {
    expect(formatClock(25 * 60)).toBe("25:00");
    expect(formatClock(61.2)).toBe("01:02");
  });
});

describe("focus lock", () => {
  it("does not count the time spent outside the app", () => {
    // Left for 90 seconds: the session ends 90 seconds later.
    expect(endAfterAway(1_000_000, 400_000, 490_000)).toBe(1_090_000);
    expect(endAfterAway(1_000_000, 400_000, 400_000)).toBe(1_000_000);
  });
});
