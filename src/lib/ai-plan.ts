// What the smart study plan sends to the model and what it gets back. Client-safe.
import { z } from "zod";
import { addDays, daysLeft, type DayCounts, type Subject } from "./planner";
import type { Exam, PlanTask } from "./day-plan";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const planRequestSchema = z.object({
  today: isoDate,
  now: clock,
  availableTime: z.string().trim().min(3).max(500),
  progress: z.string().trim().min(3).max(500),
  subjects: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        remaining: z.number().int().min(1).max(2000),
        difficulty: z.enum(["easy", "medium", "hard"]),
        examDate: isoDate,
        daysLeft: z.number().int().min(0).max(1000),
        todayQuota: z.number().int().min(0).max(2000),
        todayDone: z.number().int().min(0).max(2000),
      }),
    )
    .min(1)
    .max(40),
  exams: z.array(z.object({ name: z.string().min(1).max(80), date: isoDate })).max(40),
  tasks: z
    .array(z.object({ title: z.string().min(1).max(100), time: z.string().max(5), done: z.boolean() }))
    .max(60),
});
export type PlanRequest = z.infer<typeof planRequestSchema>;

export const planSchema = z.object({
  summary: z.string(),
  sessions: z.array(
    z.object({
      start: z.string(),
      minutes: z.number(),
      subject: z.string(),
      lessons: z.number(),
      focus: z.string(),
    }),
  ),
  tips: z.array(z.string()),
});
export type StudyPlan = z.infer<typeof planSchema>;

export type PlanResult = { ok: true; plan: StudyPlan } | { ok: false; error: string };

/** A plan kept on the device so it can be read again without internet. */
export interface SavedPlan {
  date: string;
  availableTime: string;
  progress: string;
  plan: StudyPlan;
}

interface Source {
  today: string;
  now: string;
  availableTime: string;
  progress: string;
  subjects: Subject[];
  quota: DayCounts;
  done: DayCounts;
  exams: Exam[];
  tasks: PlanTask[];
}

/** Only unfinished subjects, upcoming exams and today's tasks are sent. */
export function buildPlanRequest(src: Source): PlanRequest {
  return {
    today: src.today,
    now: src.now,
    availableTime: src.availableTime.trim(),
    progress: src.progress.trim(),
    subjects: src.subjects
      .filter((s) => s.total - s.completed > 0)
      .slice(0, 40)
      .map((s) => ({
        name: s.name.slice(0, 80),
        remaining: s.total - s.completed,
        difficulty: s.difficulty,
        examDate: addDays(s.deadline, 1),
        daysLeft: daysLeft(s, src.today),
        todayQuota: src.quota[s.id] ?? 0,
        todayDone: src.done[s.id] ?? 0,
      })),
    exams: src.exams
      .filter((e) => e.date >= src.today)
      .slice(0, 40)
      .map((e) => ({ name: e.name.slice(0, 80), date: e.date })),
    tasks: src.tasks
      .filter((t) => t.date === src.today)
      .slice(0, 60)
      .map((t) => ({ title: t.title.slice(0, 100), time: t.time, done: t.done })),
  };
}
