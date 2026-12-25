import { useCallback, useEffect, useState } from "react";
import {
  addDays,
  buildQuota,
  toISO,
  type DayCounts,
  type Difficulty,
  type StudyItem,
  type Subject,
} from "@/lib/planner";
import { carryOver, dayRecord, type DayRecord, type Exam, type PlanTask } from "@/lib/day-plan";
import type { SavedPlan } from "@/lib/ai-plan";
import type { City, MethodKey } from "@/lib/prayer";
import type { ExtraAlarm } from "@/lib/alarm";
import { trimLog, type Habit, type HabitLog } from "@/lib/habits";
import { DEFAULT_POMODORO, type PomodoroConfig } from "@/lib/pomodoro";

// The key keeps its first name so plans saved before the rename still open.
const STORAGE_KEY = "lahheq:v1";

export interface Settings {
  /** The user asked for device notifications. */
  notify: boolean;
  dailyTime: string;
  taskAlerts: boolean;
  prayerAlerts: boolean;
  adhkarAlerts: boolean;
  city: City | null;
  method: MethodKey;
  /** Wake-up alarm. */
  wakeOn: boolean;
  wakeTime: string;
  /** Bedtime reminder. */
  bedOn: boolean;
  bedTime: string;
  /** Other alarms the user added. */
  alarms: ExtraAlarm[];
}

const DEFAULT_SETTINGS: Settings = {
  notify: false,
  dailyTime: "07:00",
  taskAlerts: true,
  prayerAlerts: true,
  adhkarAlerts: true,
  city: null,
  method: "egyptian",
  wakeOn: false,
  wakeTime: "06:00",
  bedOn: false,
  bedTime: "22:30",
  alarms: [],
};

interface Day {
  date: string;
  quota: DayCounts;
  done: DayCounts;
}

export interface PlannerState {
  subjects: Subject[];
  /** Today's frozen share, so ticking a lesson never reshuffles the day. */
  day: Day;
  tasks: PlanTask[];
  /** Exams added by hand; each subject also has its own. */
  exams: Exam[];
  /** How past days ended. */
  history: Record<string, DayRecord>;
  /** Prayers marked as performed, per day. */
  prayers: Record<string, string[]>;
  /** Last plan written by the assistant; kept so it can be read offline. */
  aiPlan: SavedPlan | null;
  /** Best result in each brain game. */
  scores: Record<string, number>;
  /** The user's own daily routine and the days each part of it was done. */
  habits: Habit[];
  habitLog: HabitLog;
  /** Quran readings ticked, per day, by the prayer they follow. */
  wird: Record<string, string[]>;
  pomodoro: PomodoroConfig;
  settings: Settings;
}

export interface SubjectInput {
  name: string;
  /** Lessons still to study. */
  lessons: number;
  difficulty: Difficulty;
  /** Days left before the exam, today included. */
  days: number;
  time: string;
  /** Named lessons and homework still to study; empty when only a count was given. */
  items: StudyItem[];
}

/** Lessons already finished keep their names; new names follow them. */
function mergeItems(previous: Subject | undefined, remaining: StudyItem[]): StudyItem[] | null {
  if (remaining.length === 0) return null;
  const doneCount = previous?.completed ?? 0;
  const finished = Array.from(
    { length: doneCount },
    (_, i): StudyItem =>
      previous?.items?.[i] ?? { name: `الدرس ${i + 1}`, branch: "", homework: false },
  );
  return [...finished, ...remaining];
}

function freshDay(subjects: Subject[], date: string, done: DayCounts): Day {
  const kept: DayCounts = {};
  for (const s of subjects) {
    const n = done[s.id] ?? 0;
    if (n > 0) kept[s.id] = n;
  }
  return { date, done: kept, quota: buildQuota(subjects, date, kept) };
}

/** Closes the previous day: records how it ended and moves unfinished tasks to today. */
function rollToToday(state: PlannerState): PlannerState {
  const today = toISO(new Date());
  const previous = state.day.date;
  if (previous === today) return state;
  const record = dayRecord(previous, state.day.quota, state.day.done, state.tasks);
  return {
    ...state,
    history: record.total > 0 ? { ...state.history, [previous]: record } : state.history,
    tasks: carryOver(state.tasks, today),
    day: freshDay(state.subjects, today, {}),
  };
}

function emptyState(): PlannerState {
  return {
    subjects: [],
    day: freshDay([], toISO(new Date()), {}),
    tasks: [],
    exams: [],
    history: {},
    prayers: {},
    aiPlan: null,
    scores: {},
    habits: [],
    habitLog: {},
    wird: {},
    pomodoro: DEFAULT_POMODORO,
    settings: DEFAULT_SETTINGS,
  };
}

function load(): PlannerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    if (!Array.isArray(parsed.subjects) || !parsed.day) return emptyState();
    return rollToToday({
      subjects: parsed.subjects.map((s) => ({ ...s, time: s.time ?? "" })),
      day: parsed.day,
      tasks: parsed.tasks ?? [],
      exams: parsed.exams ?? [],
      history: parsed.history ?? {},
      prayers: parsed.prayers ?? {},
      aiPlan: parsed.aiPlan ?? null,
      scores: parsed.scores ?? {},
      habits: parsed.habits ?? [],
      habitLog: parsed.habitLog ?? {},
      wird: parsed.wird ?? {},
      pomodoro: { ...DEFAULT_POMODORO, ...parsed.pomodoro },
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
    });
  } catch {
    return emptyState();
  }
}

export function usePlanner() {
  const [state, setState] = useState<PlannerState | null>(null);

  useEffect(() => {
    setState(load());
    // Leaving the page open overnight must still move the plan to the new day.
    const refresh = () => setState((s) => (s ? rollToToday(s) : s));
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the plan still works for this visit.
    }
  }, [state]);

  const update = useCallback((fn: (s: PlannerState) => PlannerState) => {
    setState((s) => (s ? fn(rollToToday(s)) : s));
  }, []);

  const saveSubject = useCallback(
    (input: SubjectInput, editId?: string) => {
      update((s) => {
        const deadline = addDays(s.day.date, input.days - 1);
        const existing = editId ? s.subjects.find((x) => x.id === editId) : undefined;
        const items = mergeItems(existing, input.items);
        const { items: _old, ...kept } = existing ?? {
          id: crypto.randomUUID(),
          completed: 0,
        };
        const saved: Subject = {
          ...kept,
          name: input.name,
          difficulty: input.difficulty,
          deadline,
          time: input.time,
          total: items ? items.length : kept.completed + input.lessons,
          ...(items ? { items } : {}),
        };
        const subjects = existing
          ? s.subjects.map((x) => (x.id === existing.id ? saved : x))
          : [...s.subjects, saved];
        return { ...s, subjects, day: freshDay(subjects, s.day.date, s.day.done) };
      });
    },
    [update],
  );

  const removeSubject = useCallback(
    (id: string) => {
      update((s) => {
        const subjects = s.subjects.filter((x) => x.id !== id);
        return { ...s, subjects, day: freshDay(subjects, s.day.date, s.day.done) };
      });
    },
    [update],
  );

  /** Sets how many of today's lessons of a subject are finished. */
  const setDoneToday = useCallback(
    (id: string, count: number) => {
      update((s) => {
        const quota = s.day.quota[id] ?? 0;
        const next = Math.max(0, Math.min(quota, count));
        const delta = next - (s.day.done[id] ?? 0);
        if (delta === 0) return s;
        return {
          ...s,
          subjects: s.subjects.map((x) =>
            x.id === id ? { ...x, completed: x.completed + delta } : x,
          ),
          day: { ...s.day, done: { ...s.day.done, [id]: next } },
        };
      });
    },
    [update],
  );

  const addTask = useCallback(
    (title: string, time: string, date: string) => {
      update((s) => ({
        ...s,
        tasks: [
          ...s.tasks,
          { id: crypto.randomUUID(), title, time, date, done: false, carried: false },
        ],
      }));
    },
    [update],
  );

  const toggleTask = useCallback(
    (id: string) => {
      update((s) => ({
        ...s,
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
    },
    [update],
  );

  const removeTask = useCallback(
    (id: string) => {
      update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
    },
    [update],
  );

  const addExam = useCallback(
    (name: string, date: string) => {
      update((s) => ({ ...s, exams: [...s.exams, { id: crypto.randomUUID(), name, date }] }));
    },
    [update],
  );

  const removeExam = useCallback(
    (id: string) => {
      update((s) => ({ ...s, exams: s.exams.filter((e) => e.id !== id) }));
    },
    [update],
  );

  const togglePrayer = useCallback(
    (key: string) => {
      update((s) => {
        const today = s.prayers[s.day.date] ?? [];
        const next = today.includes(key) ? today.filter((k) => k !== key) : [...today, key];
        return { ...s, prayers: { ...s.prayers, [s.day.date]: next } };
      });
    },
    [update],
  );

  const saveAiPlan = useCallback(
    (plan: SavedPlan) => {
      update((s) => ({ ...s, aiPlan: plan }));
    },
    [update],
  );

  /** Keeps a game result when it beats the saved one. */
  const saveScore = useCallback(
    (game: string, value: number, better: "high" | "low") => {
      update((s) => {
        const best = s.scores[game];
        const wins = best === undefined || (better === "high" ? value > best : value < best);
        return wins ? { ...s, scores: { ...s.scores, [game]: value } } : s;
      });
    },
    [update],
  );

  const addHabit = useCallback(
    (title: string, time: string) => {
      update((s) => ({ ...s, habits: [...s.habits, { id: crypto.randomUUID(), title, time }] }));
    },
    [update],
  );

  const removeHabit = useCallback(
    (id: string) => {
      update((s) => ({ ...s, habits: s.habits.filter((h) => h.id !== id) }));
    },
    [update],
  );

  /** Ticks an entry of a per-day list (habits done, readings read) on or off for today. */
  const toggleToday = useCallback(
    (list: "habitLog" | "wird", key: string) => {
      update((s) => {
        const today = s[list][s.day.date] ?? [];
        const next = today.includes(key) ? today.filter((k) => k !== key) : [...today, key];
        return { ...s, [list]: trimLog({ ...s[list], [s.day.date]: next }, s.day.date) };
      });
    },
    [update],
  );
  const toggleHabit = useCallback((id: string) => toggleToday("habitLog", id), [toggleToday]);
  const toggleWird = useCallback((prayer: string) => toggleToday("wird", prayer), [toggleToday]);

  const updatePomodoro = useCallback(
    (patch: Partial<PomodoroConfig>) => {
      update((s) => ({ ...s, pomodoro: { ...s.pomodoro, ...patch } }));
    },
    [update],
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
    },
    [update],
  );

  /** Removes subjects, tasks, exams and progress; prayer and alert settings stay. */
  const clearAll = useCallback(() => {
    update((s) => ({
      ...s,
      subjects: [],
      tasks: [],
      exams: [],
      history: {},
      aiPlan: null,
      day: freshDay([], s.day.date, {}),
    }));
  }, [update]);

  return {
    state,
    saveSubject,
    removeSubject,
    setDoneToday,
    addTask,
    toggleTask,
    removeTask,
    addExam,
    removeExam,
    togglePrayer,
    saveAiPlan,
    saveScore,
    addHabit,
    removeHabit,
    toggleHabit,
    toggleWird,
    updatePomodoro,
    updateSettings,
    clearAll,
  };
}

export type Planner = ReturnType<typeof usePlanner>;
