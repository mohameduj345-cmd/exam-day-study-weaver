import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpenCheck, WifiOff } from "lucide-react";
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
import { PlanView } from "@/components/planner/PlanView";
import { PomodoroTimer } from "@/components/planner/PomodoroTimer";
import { SubjectForm } from "@/components/planner/SubjectForm";
import { SubjectList } from "@/components/planner/SubjectList";
import { usePlanner } from "@/hooks/use-planner";
import { lessonsLabel, type Subject } from "@/lib/planner";

const TITLE = "لَحِّق — وزّع تراكماتك الدراسية قبل الامتحان";
const DESCRIPTION =
  "أدخل موادّك وعدد الدروس المتراكمة وصعوبتها والأيام المتبقية، ويوزّعها لَحِّق على أيامك. مجاني بالكامل ويعمل بلا إنترنت.";

export const Route = createFileRoute("/")({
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
  const { state, saveSubject, removeSubject, setDoneToday, clearAll } = usePlanner();
  const [editing, setEditing] = useState<Subject | null>(null);

  const subjects = state?.subjects ?? [];
  const remaining = subjects.reduce((n, s) => n + s.total - s.completed, 0);

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 py-6">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" width={48} height={48} className="size-12 rounded-xl" />
          <div>
            <h1 className="font-display text-4xl leading-none font-bold text-primary">لَحِّق</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">خلّص تراكماتك قبل الامتحان</p>
          </div>
        </div>
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
          <WifiOff className="size-3.5" />
          يعمل بلا إنترنت · بياناتك على جهازك
        </p>
      </header>

      {!state ? (
        <div className="h-64 animate-pulse rounded-2xl bg-muted" aria-label="جارٍ التحميل" />
      ) : (
        <main className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <div className="space-y-6">
            <SubjectForm
              editing={editing}
              today={state.day.date}
              onSave={saveSubject}
              onCancelEdit={() => setEditing(null)}
            />
            <SubjectList
              subjects={subjects}
              today={state.day.date}
              onEdit={setEditing}
              onRemove={(id) => {
                if (editing?.id === id) setEditing(null);
                removeSubject(id);
              }}
            />
            {subjects.length > 0 && (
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
                      <AlertDialogTitle>مسح كل المواد؟</AlertDialogTitle>
                      <AlertDialogDescription>
                        ستُحذف كل المواد وتقدّمك فيها من هذا الجهاز ولا يمكن استرجاعها.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>تراجع</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          setEditing(null);
                          clearAll();
                        }}
                      >
                        نعم، امسح
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>

          {subjects.length === 0 ? (
            <div className="space-y-6">
            <section className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center sm:p-14">
              <BookOpenCheck className="mx-auto size-12 text-primary" />
              <h2 className="mt-4 font-display text-3xl font-bold">جدولك يبدأ من هنا</h2>
              <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                أضف مادة واحدة على الأقل: اسمها، عدد دروسها المتراكمة، صعوبتها، وكم يوماً بقي على
                امتحانها. سنوزّع الدروس على أيامك بحيث يكون حمل كل يوم متقارباً، والمواد الأصعب تأخذ
                وقتاً أكبر.
              </p>
            </section>
            <PomodoroTimer />
            </div>
          ) : (
            <PlanView
              subjects={subjects}
              day={state.day}
              onSetDone={setDoneToday}
              afterToday={<PomodoroTimer />}
            />
          )}
        </main>
      )}
    </div>
  );
}
