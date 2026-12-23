import { cn } from "@/lib/utils";
import {
  buildSchedule,
  daysLabel,
  fromISO,
  itemBranch,
  itemLabel,
  lessonsLabel,
  type DayCounts,
  type Subject,
} from "@/lib/planner";
import { DIFFICULTY_DOT } from "./SubjectList";

const dateFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  weekday: "long",
  day: "numeric",
  month: "numeric",
});

interface Props {
  subjects: Subject[];
  day: { date: string; quota: DayCounts; done: DayCounts };
}

/** Every backlog lesson of every subject, laid out day by day. */
export function ScheduleTable({ subjects, day }: Props) {
  const rows = buildSchedule(subjects, day.date, day.quota, day.done)
    .map((d) => ({
      date: d.date,
      lessons: d.lessons,
      subjects: subjects.filter((s) => (d.lessons[s.id]?.length ?? 0) > 0),
    }))
    .filter((row) => row.subjects.length > 0);
  const total = rows.reduce(
    (n, row) => n + row.subjects.reduce((m, s) => m + (row.lessons[s.id]?.length ?? 0), 0),
    0,
  );

  return (
    <section aria-labelledby="table-title" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="table-title" className="font-display text-3xl font-bold text-primary">
          جدول التوزيع
        </h2>
        {rows.length > 0 && (
          <p className="text-sm text-muted-foreground" data-testid="table-summary">
            {lessonsLabel(total)} على {daysLabel(rows.length)}
          </p>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          لا دروس موزّعة بعد. أضف موادّك المتراكمة من قسم المواد ليظهر جدولها هنا.
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-paper">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="w-24 p-2.5 text-start font-medium sm:w-36">
                  اليوم
                </th>
                <th scope="col" className="w-20 p-2.5 text-start font-medium sm:w-32">
                  المادة
                </th>
                <th scope="col" className="p-2.5 text-start font-medium">
                  الدروس والواجبات
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) =>
                row.subjects.map((s, i) => (
                  <tr key={row.date + s.id} className="border-t border-border align-top" data-testid="table-row">
                    {i === 0 && (
                      <th
                        scope="row"
                        rowSpan={row.subjects.length}
                        className={cn("border-e border-border p-2.5 text-start font-bold", r % 2 === 1 && "bg-muted/40")}
                      >
                        {row.date === day.date && <span className="block text-xs font-medium text-muted-foreground">اليوم</span>}
                        {dateFormat.format(fromISO(row.date))}
                      </th>
                    )}
                    <td className="p-2.5 font-medium">
                      <span className="flex items-center gap-1.5">
                        <span className={cn("size-2 shrink-0 rounded-full", DIFFICULTY_DOT[s.difficulty])} />
                        <span className="min-w-0 break-words">{s.name}</span>
                      </span>
                    </td>
                    <td className="p-2.5">
                      <ul className="space-y-1">
                        {(row.lessons[s.id] ?? []).map((n) => {
                          const branch = itemBranch(s, n);
                          return (
                            <li key={n} className={cn(n <= s.completed && "text-muted-foreground line-through")}>
                              {itemLabel(s, n)}
                              {branch && (
                                <span className="ms-1.5 inline-block rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground no-underline">
                                  {branch}
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
