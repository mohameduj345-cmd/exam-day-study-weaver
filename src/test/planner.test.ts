import { describe, expect, it } from "vitest";
import {
  branchBacklog,
  branchSuggestions,
  buildQuota,
  buildSchedule,
  buildUpcoming,
  distribute,
  itemLabel,
  type Subject,
} from "@/lib/planner";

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

describe("the table of named lessons", () => {
  const arabic: Subject = {
    id: "ar",
    name: "عربي",
    total: 4,
    completed: 0,
    difficulty: "medium",
    deadline: "2026-12-21",
    time: "",
    items: [
      { name: "قصيدة النيل", branch: "نصوص", homework: false },
      { name: "المبتدأ والخبر", branch: "نحو", homework: false },
      { name: "تدريبات النحو", branch: "نحو", homework: true },
      { name: "التشبيه", branch: "بلاغة", homework: false },
    ],
  };

  it("puts every named lesson and homework on a day, in order, up to the last day", () => {
    const quota = buildQuota([arabic], "2026-12-20", {});
    const days = buildSchedule([arabic], "2026-12-20", quota, {});
    expect(days.map((d) => d.date)).toEqual(["2026-12-20", "2026-12-21"]);
    expect(days.flatMap((d) => d.lessons["ar"] ?? []).map((n) => itemLabel(arabic, n))).toEqual([
      "قصيدة النيل",
      "المبتدأ والخبر",
      "واجب: تدريبات النحو",
      "التشبيه",
    ]);
  });

  it("distributes all four subjects, each inside its own days", () => {
    const make = (id: string, total: number, deadline: string, difficulty: Subject["difficulty"]): Subject => ({
      id,
      name: id,
      total,
      completed: 0,
      difficulty,
      deadline,
      time: "",
    });
    const four = [
      make("عربي", 12, "2026-12-29", "medium"),
      make("فيزياء", 9, "2026-12-25", "hard"),
      make("تاريخ", 7, "2026-12-27", "easy"),
      make("English", 10, "2026-12-31", "medium"),
    ];
    const days = buildSchedule(four, "2026-12-20", buildQuota(four, "2026-12-20", {}), {});
    for (const s of four) {
      const placed = days.filter((d) => (d.lessons[s.id]?.length ?? 0) > 0);
      expect(placed.reduce((n, d) => n + (d.lessons[s.id]?.length ?? 0), 0)).toBe(s.total);
      expect(placed.every((d) => d.date <= s.deadline)).toBe(true);
    }
  });

  it("counts what is left in each branch, homework apart", () => {
    expect(branchBacklog({ ...arabic, completed: 1 })).toEqual([
      { branch: "نحو", count: 1 },
      { branch: "واجبات", count: 1 },
      { branch: "بلاغة", count: 1 },
    ]);
  });

  it("offers the usual branches of Arabic", () => {
    expect(branchSuggestions("عربي")).toEqual(expect.arrayContaining(["نصوص", "قراءة", "نحو", "بلاغة"]));
  });
});
