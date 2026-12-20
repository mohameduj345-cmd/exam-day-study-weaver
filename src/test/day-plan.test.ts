import { describe, expect, it } from "vitest";
import {
  allExams,
  carryOver,
  dayRecord,
  examAlerts,
  examAlertText,
  isComplete,
  type PlanTask,
} from "@/lib/day-plan";
import { buildReminders, dueReminders } from "@/lib/reminders";
import type { Subject } from "@/lib/planner";

const task = (over: Partial<PlanTask>): PlanTask => ({
  id: "t",
  title: "حل واجب",
  date: "2026-12-20",
  time: "",
  done: false,
  carried: false,
  ...over,
});

const physics: Subject = {
  id: "p",
  name: "الفيزياء",
  total: 6,
  completed: 0,
  difficulty: "hard",
  deadline: "2026-12-22",
  time: "17:00",
};

describe("unfinished tasks", () => {
  it("move to the next day, finished ones stay where they were done", () => {
    const moved = carryOver(
      [task({ id: "a" }), task({ id: "b", done: true }), task({ id: "c", date: "2026-12-25" })],
      "2026-12-21",
    );
    expect(moved.map((t) => t.date)).toEqual(["2026-12-21", "2026-12-20", "2026-12-25"]);
    expect(moved[0]?.carried).toBe(true);
  });
});

describe("day completion mark", () => {
  it("is earned only when every lesson and task of the day is done", () => {
    const tasks = [task({ id: "a", done: true }), task({ id: "b" })];
    const partly = dayRecord("2026-12-20", { p: 2 }, { p: 2 }, tasks);
    expect(partly).toEqual({ done: 3, total: 4 });
    expect(isComplete(partly)).toBe(false);
    const all = dayRecord("2026-12-20", { p: 2 }, { p: 2 }, [task({ done: true })]);
    expect(isComplete(all)).toBe(true);
  });

  it("is not given to a day with nothing planned", () => {
    expect(isComplete(dayRecord("2026-12-20", {}, {}, []))).toBe(false);
  });
});

describe("exam alerts", () => {
  const exams = allExams([physics], [{ id: "x", name: "الأحياء", date: "2026-12-30" }]);

  it("puts a subject's exam on the day after its last study day", () => {
    expect(exams[0]).toMatchObject({ name: "الفيزياء", date: "2026-12-23" });
  });

  it("start three days before the exam and last until exam day", () => {
    expect(examAlerts(exams, "2026-12-19")).toEqual([]);
    expect(examAlerts(exams, "2026-12-20").map(examAlertText)).toEqual(["امتحان الفيزياء بعد 3 أيام"]);
    expect(examAlerts(exams, "2026-12-23").map(examAlertText)).toEqual(["امتحان الفيزياء اليوم"]);
    expect(examAlerts(exams, "2026-12-24")).toEqual([]);
  });
});

describe("alerts", () => {
  const settings = { dailyTime: "07:00", taskAlerts: true, prayerAlerts: true, adhkarAlerts: false };
  const reminders = buildReminders({
    today: "2026-12-20",
    settings,
    subjects: [physics],
    quota: { p: 2 },
    done: {},
    tasks: [task({ id: "a", time: "18:30" }), task({ id: "b", time: "09:00", done: true })],
    alerts: examAlerts(allExams([physics], []), "2026-12-20"),
    prayers: [{ key: "dhuhr", label: "الظهر", minutes: 12 * 60 }],
  });

  it("sends the daily summary and the exam alert from the daily time onwards", () => {
    expect(dueReminders(reminders, 6 * 60 + 59, [])).toEqual([]);
    const due = dueReminders(reminders, 7 * 60, []);
    expect(due.map((r) => r.key)).toEqual(["daily", "exam-subject-p"]);
    expect(due[0]?.body).toBe("عليك اليوم درسان ومهمة واحدة.");
  });

  it("alerts each unfinished task and each prayer at its own time, once", () => {
    const keys = (now: number, fired: string[] = ["daily", "exam-subject-p"]) =>
      dueReminders(reminders, now, fired).map((r) => r.key);
    expect(keys(12 * 60)).toEqual(["prayer-dhuhr"]);
    expect(keys(17 * 60)).toEqual(["study-p-17:00"]);
    expect(keys(18 * 60 + 30)).toEqual(["task-a-18:30"]);
    expect(keys(18 * 60 + 30, ["daily", "exam-subject-p", "task-a-18:30"])).toEqual([]);
    expect(keys(9 * 60)).toEqual([]);
  });
});

import { buildPlanRequest } from "@/lib/ai-plan";

describe("what the smart plan is built on", () => {
  it("sends unfinished subjects with their exam date, upcoming exams and today's tasks only", () => {
    const base = { difficulty: "hard" as const, deadline: "2026-12-22", time: "" };
    const request = buildPlanRequest({
      today: "2026-12-20",
      now: "16:00",
      availableTime: " من 4 إلى 10 ",
      progress: "متأخر",
      subjects: [
        { ...base, id: "a", name: "فيزياء", total: 9, completed: 3 },
        { ...base, id: "b", name: "أحياء", total: 4, completed: 4 },
      ],
      quota: { a: 2 },
      done: { a: 1 },
      exams: [
        { id: "x", name: "كيمياء", date: "2026-12-19" },
        { id: "y", name: "فيزياء", date: "2026-12-23" },
      ],
      tasks: [
        { id: "t1", title: "واجب", date: "2026-12-20", time: "17:00", done: false, carried: false },
        { id: "t2", title: "غداً", date: "2026-12-21", time: "09:00", done: false, carried: false },
      ],
    });
    expect(request.subjects).toEqual([
      {
        name: "فيزياء",
        remaining: 6,
        difficulty: "hard",
        examDate: "2026-12-23",
        daysLeft: 3,
        todayQuota: 2,
        todayDone: 1,
      },
    ]);
    expect(request.exams).toEqual([{ name: "فيزياء", date: "2026-12-23" }]);
    expect(request.tasks).toEqual([{ title: "واجب", time: "17:00", done: false }]);
    expect(request.availableTime).toBe("من 4 إلى 10");
  });
});
