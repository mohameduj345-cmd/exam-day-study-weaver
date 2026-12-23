import { Check, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DIFFICULTY_LABEL,
  branchBacklog,
  daysLabel,
  daysLeft,
  lessonsLabel,
  type Difficulty,
  type Subject,
} from "@/lib/planner";

export const DIFFICULTY_BADGE: Record<Difficulty, string> = {
  easy: "bg-easy-soft text-easy",
  medium: "bg-medium-soft text-medium",
  hard: "bg-hard-soft text-hard",
};

export const DIFFICULTY_DOT: Record<Difficulty, string> = {
  easy: "bg-easy",
  medium: "bg-medium",
  hard: "bg-hard",
};

interface Props {
  subjects: Subject[];
  today: string;
  onEdit: (subject: Subject) => void;
  onRemove: (id: string) => void;
}

export function SubjectList({ subjects, today, onEdit, onRemove }: Props) {
  if (subjects.length === 0) return null;
  return (
    <section aria-labelledby="subjects-title" className="space-y-3">
      <h2 id="subjects-title" className="text-lg font-bold">
        موادّك
      </h2>
      <ul className="space-y-2.5">
        {subjects.map((subject) => {
          const remaining = subject.total - subject.completed;
          const left = daysLeft(subject, today);
          const percent = Math.round((subject.completed / subject.total) * 100);
          return (
            <li key={subject.id} className="rounded-xl border border-border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-bold">{subject.name}</h3>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                        DIFFICULTY_BADGE[subject.difficulty],
                      )}
                    >
                      {DIFFICULTY_LABEL[subject.difficulty]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {remaining === 0 ? (
                      <span className="inline-flex items-center gap-1 font-medium text-easy">
                        <Check className="size-4" /> أنهيتها كلها
                      </span>
                    ) : left === 0 ? (
                      <span className="font-medium text-hard">
                        انتهت مدتها · بقي {lessonsLabel(remaining)}
                      </span>
                    ) : (
                      <>
                        بقي {lessonsLabel(remaining)} · {daysLabel(left)}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`تعديل ${subject.name}`}
                    onClick={() => onEdit(subject)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`حذف ${subject.name}`}
                    className="text-destructive hover:text-destructive"
                    onClick={() => onRemove(subject.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
              {branchBacklog(subject).length > 0 && (
                <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label={`فروع ${subject.name} المتراكمة`}>
                  {branchBacklog(subject).map((b) => (
                    <li key={b.branch} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                      {b.branch} · {b.count}
                    </li>
                  ))}
                </ul>
              )}
              <div
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label={`تقدّم ${subject.name}`}
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
