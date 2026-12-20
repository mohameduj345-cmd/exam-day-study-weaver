import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Lightbulb, Loader2, Sparkles, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { buildPlanRequest, type SavedPlan } from "@/lib/ai-plan";
import { createStudyPlan } from "@/lib/ai-plan.functions";
import type { Exam, PlanTask } from "@/lib/day-plan";
import { lessonsLabel, type DayCounts, type Subject } from "@/lib/planner";
import { formatClockTime } from "@/lib/prayer";

interface Props {
  today: string;
  subjects: Subject[];
  quota: DayCounts;
  done: DayCounts;
  exams: Exam[];
  tasks: PlanTask[];
  saved: SavedPlan | null;
  onSave: (plan: SavedPlan) => void;
}

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

function nowClock(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function AiPlanner({ today, subjects, quota, done, exams, tasks, saved, onSave }: Props) {
  const [availableTime, setAvailableTime] = useState(saved?.availableTime ?? "");
  const [progress, setProgress] = useState(saved?.progress ?? "");
  const [error, setError] = useState("");
  const create = useServerFn(createStudyPlan);
  const hasWork = subjects.some((s) => s.total - s.completed > 0);

  const mutation = useMutation({
    mutationFn: (texts: { availableTime: string; progress: string }) =>
      create({
        data: buildPlanRequest({ today, now: nowClock(), ...texts, subjects, quota, done, exams, tasks }),
      }),
    onSuccess: (result, texts) => {
      if (!result.ok) return setError(result.error);
      setError("");
      onSave({ date: today, ...texts, plan: result.plan });
    },
    onError: () => {
      setError(
        navigator.onLine
          ? "تعذّر إنشاء الخطة الآن. حاول مرة أخرى بعد قليل."
          : "لا يوجد اتصال بالإنترنت. الخطة الذكية تحتاج إلى إنترنت، وباقي حنين يعمل بدونه.",
      );
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (mutation.isPending) return;
    const texts = { availableTime: availableTime.trim(), progress: progress.trim() };
    if (texts.availableTime.length < 3) return setError("اكتب الوقت المتاح لك اليوم.");
    if (texts.progress.length < 3) return setError("اكتب مستوى إنجازك حتى الآن.");
    setError("");
    mutation.mutate(texts);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-paper sm:p-7">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <Sparkles className="size-7 shrink-0 text-primary" />
          <div className="min-w-0">
            <h2 className="font-display text-3xl font-bold">الخطة الذكية</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              صف وقتك وإنجازك، فيكتب لك المساعد خطة ليومك بحسب دروسك ومواعيد امتحاناتك.
            </p>
          </div>
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
          <Wifi className="size-3.5" />
          هذا القسم وحده يحتاج إلى إنترنت
        </p>

        {!hasWork ? (
          <div className="mt-5 rounded-xl border border-dashed border-border p-5 text-center">
            <p className="text-sm text-muted-foreground">
              أضف موادّك المتراكمة أولاً ليبني المساعد الخطة عليها.
            </p>
            <Button asChild className="mt-3 h-11">
              <Link to="/" search={{ tab: "subjects" }}>
                أضف مادة
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="ai-time" className="text-sm font-medium">
                الوقت المتاح لك اليوم
              </label>
              <Textarea
                id="ai-time"
                value={availableTime}
                onChange={(e) => setAvailableTime(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="مثال: من 4 العصر إلى 10 مساءً، وعندي درس خصوصي من 6 إلى 7"
                className="bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ai-progress" className="text-sm font-medium">
                مستوى إنجازك
              </label>
              <Textarea
                id="ai-progress"
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="مثال: متأخر في الفيزياء وأتعب بعد ساعتين، لكن الأحياء أنجزها بسرعة"
                className="bg-background"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="h-11 w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {mutation.isPending ? "يكتب المساعد خطتك…" : saved ? "أنشئ خطة جديدة" : "أنشئ خطتي"}
            </Button>
            {mutation.isPending && (
              <p role="status" className="text-center text-xs text-muted-foreground">
                قد يستغرق ذلك حتى دقيقة. لا تغلق الصفحة.
              </p>
            )}
          </form>
        )}
      </section>

      {saved && (
        <section
          aria-labelledby="ai-plan-title"
          className="rounded-2xl border border-border bg-card p-5 shadow-paper sm:p-7"
        >
          <h2 id="ai-plan-title" className="text-lg font-bold">
            {saved.date === today ? "خطتك لليوم" : "آخر خطة أنشأتها"}
          </h2>
          {saved.date !== today && (
            <p className="mt-1 text-xs text-medium">هذه الخطة ليوم سابق. أنشئ خطة جديدة لليوم.</p>
          )}
          <p className="mt-3 leading-relaxed text-muted-foreground">{saved.plan.summary}</p>

          {saved.plan.sessions.length > 0 && (
            <ol className="mt-4 space-y-2">
              {saved.plan.sessions.map((session, i) => (
                <li
                  key={i}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-border bg-background p-3"
                >
                  <span className="inline-flex h-fit items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs font-medium">
                    <Clock className="size-3" />
                    {CLOCK.test(session.start) ? formatClockTime(session.start) : session.start}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{session.subject}</p>
                    <p className="text-xs text-muted-foreground">
                      {session.minutes} دقيقة
                      {session.lessons > 0 && ` · ${lessonsLabel(session.lessons)}`}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{session.focus}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {saved.plan.tips.length > 0 && (
            <ul className="mt-4 space-y-2">
              {saved.plan.tips.map((tip, i) => (
                <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-sm">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
                  {tip}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
