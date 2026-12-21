// Pure scheduling logic: spreads backlog lessons over the days left before each exam.

export type Difficulty = "easy" | "medium" | "hard";

/** How much effort one lesson costs. A hard lesson counts as two easy ones. */
export const WEIGHT: Record<Difficulty, number> = { easy: 1, medium: 1.5, hard: 2 };

export interface Subject {
  id: string;
  name: string;
  /** All backlog lessons, finished ones included. */
  total: number;
  /** Lessons already finished. */
  completed: number;
  difficulty: Difficulty;
  /** Last study day (YYYY-MM-DD, local). */
  deadline: string;
  /** Time of day (HH:MM) the subject is studied; "" when not set. */
  time: string;
  /** Named lessons and homework in study order; lesson number n is items[n - 1]. */
  items?: StudyItem[];
}

/** One named lesson or homework of a subject. */
export interface StudyItem {
  name: string;
  /** Branch of the subject, such as نحو or بلاغة; "" when not set. */
  branch: string;
  homework: boolean;
}

export interface Task {
  id: string;
  count: number;
  difficulty: Difficulty;
  /** Last allowed day index, 0 = first day. */
  lastDay: number;
}

export type DayCounts = Record<string, number>;

/**
 * Places every lesson on the lightest day inside its subject's window, starting
 * with the subjects whose exams come first. Returns lessons per subject per day.
 */
export function distribute(tasks: Task[], preload: number[] = []): DayCounts[] {
  const active = tasks.filter((t) => t.count > 0);
  const numDays = Math.max(preload.length, 0, ...active.map((t) => t.lastDay + 1));
  const loads = Array.from({ length: numDays }, (_, i) => preload[i] ?? 0);
  const days: DayCounts[] = Array.from({ length: numDays }, () => ({}));
  const ordered = [...active].sort(
    (a, b) => a.lastDay - b.lastDay || WEIGHT[b.difficulty] - WEIGHT[a.difficulty],
  );
  for (const task of ordered) {
    const weight = WEIGHT[task.difficulty];
    for (let n = 0; n < task.count; n++) {
      let best = 0;
      let bestLoad = Infinity;
      for (let d = 0; d <= task.lastDay; d++) {
        const load = loads[d] ?? 0;
        if (load < bestLoad - 1e-9) {
          bestLoad = load;
          best = d;
        }
      }
      loads[best] = bestLoad + weight;
      const day = days[best];
      if (day) day[task.id] = (day[task.id] ?? 0) + 1;
    }
  }
  return days;
}

// ---- dates (local calendar days as YYYY-MM-DD) ----

export function toISO(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const date = fromISO(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = fromISO(fromIso);
  const b = fromISO(toIso);
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86_400_000,
  );
}

/** Study days left for a subject, today included. 0 means its time has passed. */
export function daysLeft(subject: Subject, today: string): number {
  return Math.max(0, diffDays(today, subject.deadline) + 1);
}

// ---- the plan ----

/**
 * Today's share of each subject. `done` holds lessons already finished today,
 * so the effort spent counts and finished work is never handed out again.
 */
export function buildQuota(subjects: Subject[], today: string, done: DayCounts): DayCounts {
  const tasks: Task[] = subjects.map((s) => ({
    id: s.id,
    count: s.total - s.completed,
    difficulty: s.difficulty,
    lastDay: Math.max(0, diffDays(today, s.deadline)),
  }));
  const spent = subjects.reduce((sum, s) => sum + (done[s.id] ?? 0) * WEIGHT[s.difficulty], 0);
  const first = distribute(tasks, [spent])[0] ?? {};
  const quota: DayCounts = {};
  for (const s of subjects) {
    const amount = (done[s.id] ?? 0) + (first[s.id] ?? 0);
    if (amount > 0) quota[s.id] = amount;
  }
  return quota;
}

/** Lessons per subject for each day after today (index 0 = tomorrow). */
export function buildUpcoming(
  subjects: Subject[],
  today: string,
  quota: DayCounts,
  done: DayCounts,
): DayCounts[] {
  const tasks: Task[] = [];
  for (const s of subjects) {
    const last = diffDays(today, s.deadline) - 1;
    const leftToday = (quota[s.id] ?? 0) - (done[s.id] ?? 0);
    const count = s.total - s.completed - leftToday;
    if (last >= 0 && count > 0) {
      tasks.push({ id: s.id, count, difficulty: s.difficulty, lastDay: last });
    }
  }
  return distribute(tasks);
}

export function dayLoad(counts: DayCounts, subjects: Subject[]): number {
  return subjects.reduce((sum, s) => sum + (counts[s.id] ?? 0) * WEIGHT[s.difficulty], 0);
}

// ---- the table ----

export interface ScheduleDay {
  date: string;
  /** Lesson numbers (1-based) of each subject on this day. */
  lessons: Record<string, number[]>;
}

/** The whole distribution: today first, then every following day that has work. */
export function buildSchedule(
  subjects: Subject[],
  today: string,
  quota: DayCounts,
  done: DayCounts,
): ScheduleDay[] {
  const next: Record<string, number> = {};
  const take = (counts: DayCounts, date: string): ScheduleDay => {
    const lessons: Record<string, number[]> = {};
    for (const s of subjects) {
      const count = counts[s.id] ?? 0;
      if (count <= 0) continue;
      const from = next[s.id] ?? s.completed - (done[s.id] ?? 0) + 1;
      lessons[s.id] = Array.from({ length: count }, (_, i) => from + i);
      next[s.id] = from + count;
    }
    return { date, lessons };
  };
  const days = [take(quota, today)];
  buildUpcoming(subjects, today, quota, done).forEach((counts, i) => {
    days.push(take(counts, addDays(today, i + 1)));
  });
  return days.filter((d, i) => i === 0 || Object.keys(d.lessons).length > 0);
}

/** Name of a subject's lesson number n (1-based). */
export function itemLabel(subject: Subject, n: number): string {
  const item = subject.items?.[n - 1];
  if (!item) return `الدرس ${n}`;
  return item.homework ? `واجب: ${item.name}` : item.name;
}

export function itemBranch(subject: Subject, n: number): string {
  return subject.items?.[n - 1]?.branch ?? "";
}

/** Unfinished lessons counted per branch, in the order the branches first appear. */
export function branchBacklog(subject: Subject): { branch: string; count: number }[] {
  const out: { branch: string; count: number }[] = [];
  for (const item of (subject.items ?? []).slice(subject.completed)) {
    const branch = item.homework ? "واجبات" : item.branch;
    if (!branch) continue;
    const found = out.find((b) => b.branch === branch);
    if (found) found.count += 1;
    else out.push({ branch, count: 1 });
  }
  return out;
}

/** Branches usually studied in the user's subjects. */
export function branchSuggestions(subjectName: string): string[] {
  const name = subjectName.trim().toLowerCase();
  if (name.includes("عرب")) return ["نصوص", "قراءة", "نحو", "بلاغة", "أدب", "قصة", "تعبير"];
  if (name.includes("فيزي")) return ["شرح", "قوانين", "مسائل"];
  if (name.includes("تاريخ")) return ["شرح", "تواريخ مهمة", "خرائط", "أسئلة"];
  if (/english|[اإ]نجليز/.test(name)) return ["Vocabulary", "Grammar", "Reading", "Story", "Writing"];
  return [];
}

export const SUBJECT_PRESETS = ["عربي", "فيزياء", "تاريخ", "English"];

// ---- Arabic wording ----

export function lessonsLabel(n: number): string {
  if (n === 0) return "لا دروس";
  if (n === 1) return "درس واحد";
  if (n === 2) return "درسان";
  if (n <= 10) return `${n} دروس`;
  return `${n} درساً`;
}

export function daysLabel(n: number): string {
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومان";
  if (n <= 10) return `${n} أيام`;
  return `${n} يوماً`;
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "سهلة",
  medium: "متوسطة",
  hard: "صعبة",
};
