import { useState, type FormEvent } from "react";
import { Check, ChevronLeft, ChevronRight, GraduationCap, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { isComplete, type DayRecord, type Exam, type PlanTask } from "@/lib/day-plan";
import { addDays, fromISO, lessonsLabel, toISO, type DayCounts, type Subject } from "@/lib/planner";
import { DIFFICULTY_DOT } from "./SubjectList";
import { TasksCard } from "./TasksCard";

const WEEKDAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const monthFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { month: "long", year: "numeric" });
const dayFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

interface Props {
  today: string;
  subjects: Subject[];
  /** Lessons planned per date, today included. */
  lessonsByDate: Record<string, DayCounts>;
  /** How each day ended, today's live state included. */
  records: Record<string, DayRecord>;
  tasks: PlanTask[];
  exams: Exam[];
  onAddTask: (title: string, time: string, date: string) => void;
  onToggleTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
  onAddExam: (name: string, date: string) => void;
  onRemoveExam: (id: string) => void;
}

export function CalendarView(props: Props) {
  const { today, subjects, lessonsByDate, records, tasks, exams } = props;
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [examName, setExamName] = useState("");

  const first = fromISO(`${month}-01`);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  // Weeks start on Saturday.
  const offset = (first.getDay() + 1) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => addDays(`${month}-01`, i)),
  ];

  function shiftMonth(by: number) {
    setMonth(toISO(new Date(first.getFullYear(), first.getMonth() + by, 1)).slice(0, 7));
  }

  function submitExam(event: FormEvent) {
    event.preventDefault();
    const clean = examName.trim().slice(0, 60);
    if (!clean) return;
    props.onAddExam(clean, selected);
    setExamName("");
  }

  const selectedLessons = lessonsByDate[selected] ?? {};
  const selectedSubjects = subjects.filter((s) => (selectedLessons[s.id] ?? 0) > 0);
  const selectedExams = exams.filter((e) => e.date === selected);
  const selectedRecord = records[selected];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label="التقويم" className="rounded-2xl border border-border bg-card p-3 shadow-paper sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" size="icon" aria-label="الشهر السابق" onClick={() => shiftMonth(-1)}>
            <ChevronRight />
          </Button>
          <h2 className="text-lg font-bold" data-testid="calendar-month">
            {monthFormat.format(first)}
          </h2>
          <Button variant="outline" size="icon" aria-label="الشهر التالي" onClick={() => shiftMonth(1)}>
            <ChevronLeft />
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground sm:text-xs">
          {WEEKDAYS.map((d) => (
            <span key={d} className="truncate">
              {d}
            </span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((date, index) => {
            if (!date) return <span key={`blank-${index}`} />;
            const lessons = Object.values(lessonsByDate[date] ?? {}).reduce((n, v) => n + v, 0);
            const dayTasks = tasks.filter((t) => t.date === date).length;
            const hasExam = exams.some((e) => e.date === date);
            const record = records[date];
            const complete = isComplete(record);
            const missed = !!record && !complete && date < today;
            const work = lessons + dayTasks;
            return (
              <button
                key={date}
                type="button"
                aria-pressed={selected === date}
                aria-label={dayFormat.format(fromISO(date))}
                onClick={() => setSelected(date)}
                className={cn(
                  "relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                  selected === date
                    ? "border-primary bg-primary text-primary-foreground"
                    : hasExam
                      ? "border-hard bg-hard-soft text-hard"
                      : "border-border bg-background hover:bg-muted",
                  date === today && selected !== date && "border-primary",
                )}
              >
                <span className="font-bold">{Number(date.slice(8))}</span>
                <span className="flex h-3.5 items-center gap-0.5 text-[10px] leading-none">
                  {complete ? (
                    <Check className="size-3.5" data-testid="day-complete" />
                  ) : missed ? (
                    <span className="size-1.5 rounded-full bg-destructive" />
                  ) : work > 0 ? (
                    <span className="opacity-80">{work}</span>
                  ) : null}
                  {hasExam && <GraduationCap className="size-3.5" />}
                </span>
              </button>
            );
          })}
        </div>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <li className="inline-flex items-center gap-1">
            <Check className="size-3.5" /> يوم مكتمل
          </li>
          <li className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-destructive" /> يوم لم يكتمل
          </li>
          <li className="inline-flex items-center gap-1">
            <GraduationCap className="size-3.5" /> امتحان
          </li>
          <li>الرقم الصغير: عدد الدروس والمهام</li>
        </ul>
      </section>

      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-paper">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold" data-testid="selected-day">
              {dayFormat.format(fromISO(selected))}
            </h2>
            {selectedRecord && selectedRecord.total > 0 && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                  isComplete(selectedRecord) ? "bg-easy-soft text-easy" : "bg-muted text-muted-foreground",
                )}
              >
                {isComplete(selectedRecord) && <Check className="size-3.5" />}
                أُنجز {selectedRecord.done} من {selectedRecord.total}
              </span>
            )}
          </div>

          <h3 className="mt-4 text-sm font-bold text-muted-foreground">الامتحانات</h3>
          {selectedExams.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">لا امتحان في هذا اليوم.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {selectedExams.map((exam) => (
                <li
                  key={exam.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-hard-soft p-2.5 text-hard"
                >
                  <GraduationCap className="size-5" />
                  <span className="truncate font-medium">امتحان {exam.name}</span>
                  {!exam.id.startsWith("subject-") && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`حذف امتحان ${exam.name}`}
                      onClick={() => props.onRemoveExam(exam.id)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {selected >= today && (
            <form onSubmit={submitExam} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input
                aria-label="اسم الامتحان"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="أضف امتحاناً في هذا اليوم"
                maxLength={60}
                className="h-11 bg-background"
              />
              <Button type="submit" variant="secondary" className="h-11" aria-label="أضف الامتحان">
                <Plus />
              </Button>
            </form>
          )}

          <h3 className="mt-5 text-sm font-bold text-muted-foreground">الدروس</h3>
          {selectedSubjects.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">لا دروس مجدولة في هذا اليوم.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {selectedSubjects.map((s) => (
                <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-sm">
                  <span className={cn("size-2 rounded-full", DIFFICULTY_DOT[s.difficulty])} />
                  <span className="truncate font-medium">{s.name}</span>
                  <span className="text-muted-foreground">{lessonsLabel(selectedLessons[s.id] ?? 0)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <TasksCard
          title="مهام هذا اليوم"
          date={selected}
          tasks={tasks}
          canAdd={selected >= today}
          onAdd={props.onAddTask}
          onToggle={props.onToggleTask}
          onRemove={props.onRemoveTask}
        />
      </div>
    </div>
  );
}
