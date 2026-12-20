// Pure rules for daily tasks, exams and day completion.
import { addDays, diffDays, type DayCounts, type Subject } from "./planner";

export interface PlanTask {
  id: string;
  title: string;
  /** Day the task belongs to (YYYY-MM-DD). */
  date: string;
  /** Time of day (HH:MM); "" when not set. */
  time: string;
  done: boolean;
  /** True once the task was moved from an earlier day. */
  carried: boolean;
}

export interface Exam {
  id: string;
  name: string;
  date: string;
}

/** How much of a day's work was finished. */
export interface DayRecord {
  done: number;
  total: number;
}

/** Exam alerts start this many days before the exam and run until exam day. */
export const EXAM_ALERT_DAYS = 3;

/** Tasks left unfinished on earlier days move to today. */
export function carryOver(tasks: PlanTask[], today: string): PlanTask[] {
  return tasks.map((t) => (!t.done && t.date < today ? { ...t, date: today, carried: true } : t));
}

export function sortByTime<T extends { time: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
}

/** Lessons and tasks of one day, counted together. */
export function dayRecord(
  date: string,
  quota: DayCounts,
  done: DayCounts,
  tasks: PlanTask[],
): DayRecord {
  const sum = (counts: DayCounts) => Object.values(counts).reduce((n, v) => n + v, 0);
  const dayTasks = tasks.filter((t) => t.date === date);
  return {
    done: sum(done) + dayTasks.filter((t) => t.done).length,
    total: sum(quota) + dayTasks.length,
  };
}

export function isComplete(record: DayRecord | undefined): boolean {
  return !!record && record.total > 0 && record.done >= record.total;
}

/** Every exam: one per subject (the day after its last study day) plus the ones added by hand. */
export function allExams(subjects: Subject[], exams: Exam[]): Exam[] {
  const fromSubjects = subjects.map((s) => ({
    id: `subject-${s.id}`,
    name: s.name,
    date: addDays(s.deadline, 1),
  }));
  return [...fromSubjects, ...exams].sort((a, b) => a.date.localeCompare(b.date));
}

export interface ExamAlert {
  exam: Exam;
  daysUntil: number;
}

/** Exams from 3 days ahead up to today. */
export function examAlerts(exams: Exam[], today: string): ExamAlert[] {
  return exams
    .map((exam) => ({ exam, daysUntil: diffDays(today, exam.date) }))
    .filter((a) => a.daysUntil >= 0 && a.daysUntil <= EXAM_ALERT_DAYS)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

export function examAlertText(alert: ExamAlert): string {
  const { daysUntil, exam } = alert;
  if (daysUntil === 0) return `امتحان ${exam.name} اليوم`;
  if (daysUntil === 1) return `امتحان ${exam.name} غداً`;
  if (daysUntil === 2) return `امتحان ${exam.name} بعد يومين`;
  return `امتحان ${exam.name} بعد ${daysUntil} أيام`;
}
