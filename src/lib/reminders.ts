// Pure rules deciding which alerts are due at a given minute of the day.
import { examAlertText, type ExamAlert, type PlanTask } from "./day-plan";
import { lessonsLabel, type DayCounts, type Subject } from "./planner";

export interface Reminder {
  /** Unique per day, so each alert shows once. */
  key: string;
  /** Minute of the day it becomes due. */
  at: number;
  /** Minutes after `at` during which it is still worth showing. */
  grace: number;
  title: string;
  body: string;
}

export interface ReminderSettings {
  dailyTime: string;
  taskAlerts: boolean;
  prayerAlerts: boolean;
  adhkarAlerts: boolean;
}

export interface PrayerSlot {
  key: string;
  label: string;
  minutes: number;
}

const REST_OF_DAY = 24 * 60;

export function toMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function tasksLabel(n: number): string {
  if (n === 1) return "مهمة واحدة";
  if (n === 2) return "مهمتان";
  if (n <= 10) return `${n} مهام`;
  return `${n} مهمة`;
}

export interface ReminderInput {
  today: string;
  settings: ReminderSettings;
  subjects: Subject[];
  quota: DayCounts;
  done: DayCounts;
  tasks: PlanTask[];
  alerts: ExamAlert[];
  prayers: PrayerSlot[] | null;
}

export function buildReminders(input: ReminderInput): Reminder[] {
  const { settings, subjects, quota, done, alerts, prayers } = input;
  const reminders: Reminder[] = [];
  const daily = toMinutes(settings.dailyTime) ?? 7 * 60;
  const todayTasks = input.tasks.filter((t) => t.date === input.today && !t.done);
  const lessonsLeft = subjects.reduce((n, s) => n + (quota[s.id] ?? 0) - (done[s.id] ?? 0), 0);

  // The daily summary of lessons and tasks.
  const parts: string[] = [];
  if (lessonsLeft > 0) parts.push(lessonsLabel(lessonsLeft));
  if (todayTasks.length > 0) parts.push(tasksLabel(todayTasks.length));
  if (parts.length > 0) {
    reminders.push({
      key: "daily",
      at: daily,
      grace: REST_OF_DAY,
      title: "مهام اليوم",
      body: `عليك اليوم ${parts.join(" و")}.`,
    });
  }

  // Exams, from three days before until exam day.
  for (const alert of alerts) {
    reminders.push({
      key: `exam-${alert.exam.id}`,
      at: daily,
      grace: REST_OF_DAY,
      title: "تنبيه امتحان",
      body: `${examAlertText(alert)}.`,
    });
  }

  if (settings.taskAlerts) {
    for (const task of todayTasks) {
      const at = toMinutes(task.time);
      if (at === null) continue;
      reminders.push({
        key: `task-${task.id}-${task.time}`,
        at,
        grace: 30,
        title: "حان وقت المهمة",
        body: task.title,
      });
    }
    for (const s of subjects) {
      const at = toMinutes(s.time);
      const left = (quota[s.id] ?? 0) - (done[s.id] ?? 0);
      if (at === null || left <= 0) continue;
      reminders.push({
        key: `study-${s.id}-${s.time}`,
        at,
        grace: 30,
        title: `حان وقت ${s.name}`,
        body: `عليك اليوم ${lessonsLabel(left)}.`,
      });
    }
  }

  if (settings.prayerAlerts && prayers) {
    for (const p of prayers) {
      if (p.key === "sunrise") continue;
      reminders.push({
        key: `prayer-${p.key}`,
        at: p.minutes,
        grace: 20,
        title: `حان وقت صلاة ${p.label}`,
        body: "حيّ على الصلاة.",
      });
    }
  }

  if (settings.adhkarAlerts) {
    const fajr = prayers?.find((p) => p.key === "fajr")?.minutes;
    const asr = prayers?.find((p) => p.key === "asr")?.minutes;
    reminders.push({
      key: "adhkar-morning",
      at: fajr !== undefined ? fajr + 20 : 6 * 60,
      grace: 120,
      title: "أذكار الصباح",
      body: "لا تنسَ أذكار الصباح.",
    });
    reminders.push({
      key: "adhkar-evening",
      at: asr !== undefined ? asr + 20 : 16 * 60 + 30,
      grace: 120,
      title: "أذكار المساء",
      body: "لا تنسَ أذكار المساء.",
    });
  }

  return reminders;
}

/** Alerts whose time has come, are still fresh, and were not shown yet today. */
export function dueReminders(reminders: Reminder[], nowMinutes: number, fired: string[]): Reminder[] {
  return reminders.filter(
    (r) => nowMinutes >= r.at && nowMinutes - r.at <= r.grace && !fired.includes(r.key),
  );
}
