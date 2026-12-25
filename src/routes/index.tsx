import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlarmClock,
  Bell,
  BookLock,
  BookOpenCheck,
  CalendarDays,
  Check,
  GraduationCap,
  ListChecks,
  MoonStar,
  Sparkles,
  Table2,
  WifiOff,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { AiPlanner } from "@/components/planner/AiPlanner";
import { AlarmRinger } from "@/components/planner/AlarmRinger";
import { AlarmView } from "@/components/planner/AlarmView";
import { ScheduleTable } from "@/components/planner/ScheduleTable";
import { AlertSettings } from "@/components/planner/AlertSettings";
import { CalendarView } from "@/components/planner/CalendarView";
import { Diary } from "@/components/planner/Diary";
import { PlanView } from "@/components/planner/PlanView";
import { PomodoroView } from "@/components/planner/PomodoroView";
import { PrayerView } from "@/components/planner/PrayerView";
import { SubjectForm } from "@/components/planner/SubjectForm";
import { SubjectList } from "@/components/planner/SubjectList";
import { TasksCard } from "@/components/planner/TasksCard";
import { usePlanner, type Planner, type PlannerState } from "@/hooks/use-planner";
import { useReminders } from "@/hooks/use-reminders";
import { cn } from "@/lib/utils";
import { allExams, dayRecord, examAlerts, examAlertText, isComplete } from "@/lib/day-plan";
import {
  addDays,
  buildUpcoming,
  fromISO,
  lessonsLabel,
  type DayCounts,
  type Subject,
} from "@/lib/planner";
import { prayerSlots } from "@/lib/prayer";
import { buildReminders } from "@/lib/reminders";
import { verseForDate } from "@/lib/verses";

const TITLE = "حنين — منظّم المذاكرة والتراكمات قبل الامتحان";
const DESCRIPTION =
  "وزّع دروسك المتراكمة على أيامك، ونظّم مهامك وامتحاناتك في تقويم، مع أوقات الصلاة والأذكار والتنبيهات. مجاني بالكامل ويعمل بلا إنترنت.";

const TABS = [
  { key: "today", label: "اليوم", icon: ListChecks },
  { key: "subjects", label: "المواد", icon: BookOpenCheck },
  { key: "table", label: "الجدول", icon: Table2 },
  { key: "alarm", label: "المنبّه", icon: AlarmClock },
  { key: "ai", label: "المساعد", icon: Sparkles },
  { key: "calendar", label: "التقويم", icon: CalendarDays },
  { key: "prayer", label: "الصلاة", icon: MoonStar },
  { key: "diary", label: "مذكراتي", icon: BookLock },
  { key: "alerts", label: "تنبيهات", icon: Bell },
] as const;
type Tab = (typeof TABS)[number]["key"];

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = TABS.find((t) => t.key === search["tab"])?.key;
    return tab && tab !== "today" ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const planner = usePlanner();
  const tab = Route.useSearch().tab ?? "today";

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-28 sm:px-6 lg:pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3 py-6">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" width={48} height={48} className="size-12 rounded-xl" />
          <div>
            <h1 className="font-display text-4xl leading-none font-bold text-primary">حنين</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">رفيقك في المذاكرة قبل الامتحان</p>
          </div>
        </div>
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
          <WifiOff className="size-3.5" />
          يعمل بلا إنترنت · بياناتك على جهازك
        </p>
      </header>

      <nav
        aria-label="أقسام حنين"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:static lg:mb-6 lg:rounded-2xl lg:border lg:p-1.5"
      >
        <ul className="mx-auto flex max-w-xl overflow-x-auto lg:max-w-none lg:gap-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <li key={key} className="w-16 shrink-0 lg:w-auto lg:flex-1">
              <Link
                to="/"
                search={key === "today" ? {} : { tab: key }}
                aria-current={tab === key ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden lg:h-11 lg:flex-row lg:gap-2 lg:text-sm",
                  tab === key
                    ? "text-foreground lg:bg-primary lg:text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("size-5", tab === key && "stroke-[2.5]")} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {!planner.state ? (
        <div className="h-64 animate-pulse rounded-2xl bg-muted" aria-label="جارٍ التحميل" />
      ) : (
        <>
          <AlarmRinger settings={planner.state.settings} />
          <Sections planner={planner} state={planner.state} tab={tab} />
        </>
      )}
    </div>
  );
}

function Sections({ planner, state, tab }: { planner: Planner; state: PlannerState; tab: Tab }) {
  const [editing, setEditing] = useState<Subject | null>(null);
  const { subjects, day, tasks, settings } = state;
  const today = day.date;

  const exams = useMemo(() => allExams(subjects, state.exams), [subjects, state.exams]);
  const alerts = useMemo(() => examAlerts(exams, today), [exams, today]);
  const slots = useMemo(
    () => (settings.city ? prayerSlots(settings.city, settings.method, fromISO(today)) : null),
    [settings.city, settings.method, today],
  );
  const verse = verseForDate(today);
  const todayRecord = dayRecord(today, day.quota, day.done, tasks);
  const remaining = subjects.reduce((n, s) => n + s.total - s.completed, 0);

  const reminders = useMemo(
    () =>
      buildReminders({
        today,
        settings,
        subjects,
        quota: day.quota,
        done: day.done,
        tasks,
        alerts,
        prayers: slots,
      }),
    [today, settings, subjects, day.quota, day.done, tasks, alerts, slots],
  );
  useReminders(reminders, settings.notify);

  if (tab === "subjects") {
    return (
      <main className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <SubjectForm
          editing={editing}
          today={today}
          onSave={planner.saveSubject}
          onCancelEdit={() => setEditing(null)}
        />
        <div className="space-y-6">
          {subjects.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center sm:p-14">
              <BookOpenCheck className="mx-auto size-12 text-primary" />
              <h2 className="mt-4 font-display text-3xl font-bold">أضف موادّك المتراكمة</h2>
              <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                اكتب اسم المادة وعدد دروسها المتراكمة وصعوبتها وكم يوماً بقي على امتحانها. يوزّع حنين
                الدروس على أيامك بحيث يكون حمل كل يوم متقارباً، والمواد الأصعب تأخذ وقتاً أكبر.
              </p>
            </section>
          ) : (
            <>
              <SubjectList
                subjects={subjects}
                today={today}
                onEdit={setEditing}
                onRemove={(id) => {
                  if (editing?.id === id) setEditing(null);
                  planner.removeSubject(id);
                }}
              />
              <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                <span>المجموع المتبقي: {lessonsLabel(remaining)}</span>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                      مسح الكل
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>مسح كل شيء؟</AlertDialogTitle>
                      <AlertDialogDescription>
                        ستُحذف كل المواد والمهام والامتحانات وتقدّمك فيها من هذا الجهاز ولا يمكن
                        استرجاعها.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>تراجع</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          setEditing(null);
                          planner.clearAll();
                        }}
                      >
                        نعم، امسح
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </>
          )}
        </div>
      </main>
    );
  }

  if (tab === "table") {
    return (
      <main className="mx-auto max-w-3xl">
        <ScheduleTable subjects={subjects} day={day} />
      </main>
    );
  }

  if (tab === "alarm") {
    return (
      <main>
        <AlarmView settings={settings} onSettings={planner.updateSettings} />
      </main>
    );
  }

  if (tab === "calendar") {
    const upcoming = buildUpcoming(subjects, today, day.quota, day.done);
    const lessonsByDate: Record<string, DayCounts> = { [today]: day.quota };
    upcoming.forEach((counts, i) => {
      lessonsByDate[addDays(today, i + 1)] = counts;
    });
    return (
      <main>
        <CalendarView
          today={today}
          subjects={subjects}
          lessonsByDate={lessonsByDate}
          records={{ ...state.history, [today]: todayRecord }}
          tasks={tasks}
          exams={exams}
          onAddTask={planner.addTask}
          onToggleTask={planner.toggleTask}
          onRemoveTask={planner.removeTask}
          onAddExam={planner.addExam}
          onRemoveExam={planner.removeExam}
        />
      </main>
    );
  }

  if (tab === "ai") {
    return (
      <main>
        <AiPlanner
          today={today}
          subjects={subjects}
          quota={day.quota}
          done={day.done}
          exams={exams}
          tasks={tasks}
          saved={state.aiPlan}
          onSave={planner.saveAiPlan}
        />
      </main>
    );
  }

  if (tab === "prayer") {
    return (
      <main>
        <PrayerView
          today={today}
          settings={settings}
          slots={slots}
          prayed={state.prayers[today] ?? []}
          onTogglePrayer={planner.togglePrayer}
          onSettings={planner.updateSettings}
        />
      </main>
    );
  }

  if (tab === "diary") {
    return (
      <main>
        <Diary today={today} />
      </main>
    );
  }

  if (tab === "alerts") {
    return (
      <main>
        <AlertSettings settings={settings} onSettings={planner.updateSettings} />
      </main>
    );
  }

  const extras = (
    <>
      <TasksCard
        title="مهام اليوم"
        date={today}
        tasks={tasks}
        canAdd
        onAdd={planner.addTask}
        onToggle={planner.toggleTask}
        onRemove={planner.removeTask}
      />
      <PomodoroView config={state.pomodoro} onConfig={planner.updatePomodoro} />
    </>
  );

  return (
    <main className="mx-auto max-w-3xl space-y-6">
      <figure className="rounded-2xl border border-border bg-card p-5 text-center shadow-paper sm:p-7">
        <figcaption className="text-xs font-medium text-muted-foreground">آية اليوم</figcaption>
        <blockquote className="mt-2 font-display text-2xl leading-relaxed font-bold sm:text-3xl" data-testid="verse">
          ﴿ {verse.text} ﴾
        </blockquote>
        <p className="mt-2 text-sm text-muted-foreground">{verse.source}</p>
      </figure>

      {alerts.length > 0 && (
        <ul className="space-y-2" aria-label="تنبيهات الامتحانات">
          {alerts.map((alert) => (
            <li
              key={alert.exam.id}
              role="status"
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-hard bg-hard-soft p-3 font-medium text-hard"
            >
              <GraduationCap className="size-5" />
              {examAlertText(alert)}
            </li>
          ))}
        </ul>
      )}

      {todayRecord.total > 0 && (
        <p
          data-testid="day-status"
          className={cn(
            "flex items-center gap-2 rounded-xl border p-3 text-sm font-medium",
            isComplete(todayRecord) ? "border-easy bg-easy-soft text-easy" : "border-border bg-card",
          )}
        >
          {isComplete(todayRecord) ? (
            <>
              <Check className="size-5" /> يوم مكتمل: أنجزت كل دروس اليوم ومهامه
            </>
          ) : (
            <>
              إنجاز اليوم: {todayRecord.done} من {todayRecord.total}
            </>
          )}
        </p>
      )}

      {subjects.length === 0 ? (
        <>
          <section className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-center">
            <h2 className="font-display text-2xl font-bold">ابدأ بإضافة موادّك</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              أضف موادّك المتراكمة ليوزّع حنين دروسها على أيامك حتى الامتحان.
            </p>
            <Button asChild className="mt-4 h-11">
              <Link to="/" search={{ tab: "subjects" }}>
                أضف مادة
              </Link>
            </Button>
          </section>
          {extras}
        </>
      ) : (
        <PlanView subjects={subjects} day={day} onSetDone={planner.setDoneToday} afterToday={extras} />
      )}
    </main>
  );
}
