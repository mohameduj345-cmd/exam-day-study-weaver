import { describe, expect, it } from "vitest";
import { formatClock, nextPhase, phaseMinutes } from "@/lib/pomodoro";

describe("pomodoro sessions", () => {
  it("uses 25 minutes of focus, 5 of break and 15 of long break", () => {
    expect(phaseMinutes("focus", 25)).toBe(25);
    expect(phaseMinutes("break", 25)).toBe(5);
    expect(phaseMinutes("long", 25)).toBe(15);
  });

  it("gives a short break after a focus session and a long one after the fourth", () => {
    expect(nextPhase("focus", 1)).toBe("break");
    expect(nextPhase("focus", 3)).toBe("break");
    expect(nextPhase("focus", 4)).toBe("long");
    expect(nextPhase("focus", 8)).toBe("long");
  });

  it("returns to focus after any break", () => {
    expect(nextPhase("break", 1)).toBe("focus");
    expect(nextPhase("long", 4)).toBe("focus");
  });

  it("shows the remaining time as minutes and seconds", () => {
    expect(formatClock(25 * 60)).toBe("25:00");
    expect(formatClock(61.2)).toBe("01:02");
  });
});
