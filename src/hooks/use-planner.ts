import { useCallback, useEffect, useState } from "react";
import {
  addDays,
  buildQuota,
  toISO,
  type DayCounts,
  type Difficulty,
  type Subject,
} from "@/lib/planner";

const STORAGE_KEY = "lahheq:v1";

export interface PlannerState {
  subjects: Subject[];
  /** Today's frozen share, so ticking a lesson never reshuffles the day. */
  day: { date: string; quota: DayCounts; done: DayCounts };
}

export interface SubjectInput {
  name: string;
  /** Lessons still to study. */
  lessons: number;
  difficulty: Difficulty;
  /** Days left before the exam, today included. */
  days: number;
}

function withFreshQuota(subjects: Subject[], date: string, done: DayCounts): PlannerState {
  const kept: DayCounts = {};
  for (const s of subjects) {
    const n = done[s.id] ?? 0;
    if (n > 0) kept[s.id] = n;
  }
  return { subjects, day: { date, done: kept, quota: buildQuota(subjects, date, kept) } };
}

function rollToToday(state: PlannerState): PlannerState {
  const today = toISO(new Date());
  return state.day.date === today ? state : withFreshQuota(state.subjects, today, {});
}

function load(): PlannerState {
  const empty = withFreshQuota([], toISO(new Date()), {});
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as PlannerState;
    if (!Array.isArray(parsed.subjects) || !parsed.day) return empty;
    return rollToToday(parsed);
  } catch {
    return empty;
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
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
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
        const subjects = existing
          ? s.subjects.map((x) =>
              x.id === existing.id
                ? {
                    ...x,
                    name: input.name,
                    difficulty: input.difficulty,
                    deadline,
                    total: x.completed + input.lessons,
                  }
                : x,
            )
          : [
              ...s.subjects,
              {
                id: crypto.randomUUID(),
                name: input.name,
                total: input.lessons,
                completed: 0,
                difficulty: input.difficulty,
                deadline,
              },
            ];
        return withFreshQuota(subjects, s.day.date, s.day.done);
      });
    },
    [update],
  );

  const removeSubject = useCallback(
    (id: string) => {
      update((s) =>
        withFreshQuota(
          s.subjects.filter((x) => x.id !== id),
          s.day.date,
          s.day.done,
        ),
      );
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
          subjects: s.subjects.map((x) =>
            x.id === id ? { ...x, completed: x.completed + delta } : x,
          ),
          day: { ...s.day, done: { ...s.day.done, [id]: next } },
        };
      });
    },
    [update],
  );

  const clearAll = useCallback(() => {
    update((s) => withFreshQuota([], s.day.date, {}));
  }, [update]);

  return { state, saveSubject, removeSubject, setDoneToday, clearAll };
}
