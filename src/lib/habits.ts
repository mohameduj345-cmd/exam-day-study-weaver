// The user's own daily routine, such as exercise: the same list every day, ticked per day.
import { addDays } from "./planner";

export interface Habit {
  id: string;
  title: string;
  /** Time of day (HH:MM) for a reminder; "" when not set. */
  time: string;
}

/** Ids of the habits done on each date. */
export type HabitLog = Record<string, string[]>;

export const HABIT_IDEAS = [
  "ممارسة الرياضة",
  "المشي نصف ساعة",
  "شرب 8 أكواب ماء",
  "قراءة 10 صفحات",
  "ترتيب المكتب",
  "النوم مبكراً",
];

/** Days in a row the habit was done, ending today, or yesterday when today is not ticked yet. */
export function habitStreak(log: HabitLog, id: string, today: string): number {
  let day = (log[today] ?? []).includes(id) ? today : addDays(today, -1);
  let streak = 0;
  while ((log[day] ?? []).includes(id)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** Drops days older than `keep` days, so the saved log stays small. */
export function trimLog<T>(log: Record<string, T>, today: string, keep = 120): Record<string, T> {
  const oldest = addDays(today, -keep);
  return Object.fromEntries(Object.entries(log).filter(([date]) => date >= oldest));
}
