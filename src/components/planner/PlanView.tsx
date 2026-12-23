import type { ReactNode } from "react";
import { Check, PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addDays,
  buildUpcoming,
  dayLoad,
  fromISO,
  itemLabel,
  lessonsLabel,
  type DayCounts,
  type Subject,
} from "@/lib/planner";
import { formatClockTime } from "@/lib/prayer";
import { DIFFICULTY_DOT } from "./SubjectList";

const dateFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function rangeLabel(from: number, count: number): string {
  return count === 1 ? `الدرس ${from}` : `الدروس ${from} – ${from + count - 1}`;
}

interface Props {
  /** Shown between today's card and the following days. */
  afterToday?: ReactNode;
  subjects: Subject[];
  day: { date: string; quota: DayCounts; done: DayCounts };
  onSetDone: (id: string, count: number) => void;
}

export function PlanView({ subjects, day, onSetDone, afterToday }: Props) {
  const todaySubjects = subjects.filter((s) => (day.quota[s.id] ?? 0) > 0);
  const quotaTotal = todaySubjects.reduce((n, s) => n + (day.quota[s.id] ?? 0), 0);
  const doneTotal = todaySubjects.reduce((n, s) => n + (day.done[s.id] ?? 0), 0);
  const upcoming = buildUpcoming(subjects, day.date, day.quota, day.done);
  const maxLoad = Math.max(dayLoad(day.quota, subjects), ...upcoming.map((d) => dayLoad(d, subjects)), 1);

  // Lesson numbers continue from what today already covers.
  const nextLesson: Record<string, number> = {};
  for (const s of subjects) {
    nextLesson[s.id] = s.completed + (day.quota[s.id] ?? 0) - (day.done[s.id] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="today-title"
        className="rounded-2xl bg-primary bg-silver p-5 text-primary-foreground shadow-paper sm:p-7"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm opacity-80">{dateFormat.format(fromISO(day.date))}</p>
            <h2 id="today-title" className="font-display text-3xl font-bold sm:text-4xl">
              دروس اليوم
            </h2>
          </div>
          {quotaTotal > 0 && (
            <p className="text-sm font-medium" data-testid="today-progress">
              أنجزت {doneTotal} من {quotaTotal}
            </p>
          )}
        </div>

        {quotaTotal > 0 && (
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-primary-foreground/20">
            <div
              className="h-full rounded-full bg-gold transition-[width] duration-300"
              style={{ width: `${(doneTotal / quotaTotal) * 100}%` }}
            />
          </div>
        )}

        {quotaTotal === 0 ? (
          <p className="mt-5 text-base opacity-90">لا دروس عليك اليوم. استرح أو راجع ما أنهيته.</p>
        ) : (
          <ul className="mt-6 space-y-5">
            {todaySubjects.map((s) => {
              const quota = day.quota[s.id] ?? 0;
              const done = day.done[s.id] ?? 0;
              const first = s.completed - done + 1;
              return (
                <li key={s.id}>
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2.5 shrink-0 rounded-full ring-2 ring-primary-foreground/70", DIFFICULTY_DOT[s.difficulty])} />
                    <h3 className="min-w-0 truncate text-lg font-bold">{s.name}</h3>
                    <span className="shrink-0 text-sm opacity-75">
                      {lessonsLabel(quota)}
                      {s.time && ` · ${formatClockTime(s.time)}`}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {Array.from({ length: quota }, (_, i) => {
                      const isDone = i < done;
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={isDone}
                          aria-label={`${s.name}: ${itemLabel(s, first + i)}`}
                          onClick={() => onSetDone(s.id, isDone ? i : i + 1)}
                          className={cn(
                            "inline-flex h-11 max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-hidden",
                            isDone
                              ? "border-gold bg-gold text-foreground"
                              : "border-primary-foreground/35 hover:bg-primary-foreground/10",
                          )}
                        >
                          {isDone && <Check className="size-4" />}
                          <span className="truncate">{itemLabel(s, first + i)}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {quotaTotal > 0 && doneTotal === quotaTotal && (
          <p className="mt-6 flex items-center gap-2 rounded-xl bg-primary-foreground/10 p-3 text-sm font-medium">
            <PartyPopper className="size-5 shrink-0 text-gold" />
            أحسنت! أنهيت دروس اليوم كاملة.
          </p>
        )}
      </section>

      {afterToday}

      <section aria-labelledby="upcoming-title" className="space-y-3">
        <h2 id="upcoming-title" className="text-lg font-bold">
          الأيام القادمة
        </h2>
        {upcoming.every((d) => Object.keys(d).length === 0) ? (
          <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
            لا شيء مجدول بعد اليوم.
          </p>
        ) : (
          <ol className="space-y-2.5">
            {upcoming.map((counts, index) => {
              const items = subjects.filter((s) => (counts[s.id] ?? 0) > 0);
              if (items.length === 0) return null;
              const date = addDays(day.date, index + 1);
              const total = items.reduce((n, s) => n + (counts[s.id] ?? 0), 0);
              return (
                <li key={date} className="rounded-xl border border-border bg-card p-4" data-testid="upcoming-day">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-bold">
                      {index === 0 ? "غداً · " : ""}
                      {dateFormat.format(fromISO(date))}
                    </h3>
                    <span className="shrink-0 text-sm text-muted-foreground">{lessonsLabel(total)}</span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-primary/60"
                      style={{ width: `${(dayLoad(counts, subjects) / maxLoad) * 100}%` }}
                    />
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {items.map((s) => {
                      const count = counts[s.id] ?? 0;
                      const from = nextLesson[s.id] ?? 1;
                      nextLesson[s.id] = from + count;
                      return (
                        <li key={s.id} className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-baseline gap-2 text-sm">
                          <span className={cn("size-2 rounded-full", DIFFICULTY_DOT[s.difficulty])} />
                          <span className="font-medium">{s.name}</span>
                          <span className="text-end text-muted-foreground">
                            {s.items
                              ? Array.from({ length: count }, (_, i) => itemLabel(s, from + i)).join("، ")
                              : rangeLabel(from, count)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
