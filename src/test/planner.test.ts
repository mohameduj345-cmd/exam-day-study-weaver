import { describe, expect, it } from "vitest";
import { buildQuota, buildUpcoming, distribute, type Subject } from "@/lib/planner";

const sum = (days: Record<string, number>[], id: string) =>
  days.reduce((total, day) => total + (day[id] ?? 0), 0);

describe("distributing backlog lessons", () => {
  it("schedules every lesson, and none after its subject's last day", () => {
    const days = distribute([
      { id: "math", count: 13, difficulty: "hard", lastDay: 4 },
      { id: "arabic", count: 7, difficulty: "easy", lastDay: 9 },
    ]);
    expect(sum(days, "math")).toBe(13);
    expect(sum(days, "arabic")).toBe(7);
    expect(sum(days.slice(5), "math")).toBe(0);
    expect(days).toHaveLength(10);
  });

  it("spreads one subject evenly over its days", () => {
    const days = distribute([{ id: "a", count: 10, difficulty: "medium", lastDay: 4 }]);
    expect(days.map((d) => d["a"])).toEqual([2, 2, 2, 2, 2]);
  });

  it("gives a day of hard lessons fewer lessons than a day of easy ones", () => {
    const days = distribute([
      { id: "hard", count: 4, difficulty: "hard", lastDay: 1 },
      { id: "easy", count: 12, difficulty: "easy", lastDay: 5 },
    ]);
    expect(days.slice(0, 2).map((d) => d["hard"])).toEqual([2, 2]);
    expect(days.slice(2).map((d) => d["easy"])).toEqual([3, 3, 3, 3]);
  });
});

describe("today's share and the following days", () => {
  const subject: Subject = {
    id: "s",
    name: "فيزياء",
    total: 9,
    completed: 0,
    difficulty: "medium",
    deadline: "2026-12-22",
    time: "",
  };

  it("covers all remaining lessons between today and the last day", () => {
    const quota = buildQuota([subject], "2026-12-20", {});
    const upcoming = buildUpcoming([subject], "2026-12-20", quota, {});
    expect(quota["s"]).toBe(3);
    expect(upcoming.map((d) => d["s"])).toEqual([3, 3]);
  });

  it("puts everything on today when the time has run out", () => {
    const quota = buildQuota([subject], "2026-12-25", {});
    expect(quota["s"]).toBe(9);
    expect(buildUpcoming([subject], "2026-12-25", quota, {})).toEqual([]);
  });

  it("does not hand out again lessons finished today", () => {
    const afterTwo = { ...subject, completed: 2 };
    const quota = buildQuota([afterTwo], "2026-12-20", { s: 2 });
    const upcoming = buildUpcoming([afterTwo], "2026-12-20", quota, { s: 2 });
    expect(quota["s"]).toBe(3);
    expect(sum(upcoming, "s")).toBe(6);
  });
});
