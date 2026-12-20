import { useState, type FormEvent } from "react";
import { Check, Clock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { sortByTime, type PlanTask } from "@/lib/day-plan";
import { formatClockTime } from "@/lib/prayer";

interface Props {
  title: string;
  date: string;
  tasks: PlanTask[];
  /** Past days cannot take new tasks. */
  canAdd: boolean;
  onAdd: (title: string, time: string, date: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}

export function TasksCard({ title, date, tasks, canAdd, onAdd, onToggle, onRemove }: Props) {
  const [text, setText] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState("");
  const dayTasks = sortByTime(tasks.filter((t) => t.date === date));

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = text.trim().slice(0, 100);
    if (!clean) return setError("اكتب المهمة.");
    if (!time) return setError("اختر وقت المهمة.");
    onAdd(clean, time, date);
    setText("");
    setTime("");
    setError("");
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-paper">
      <h2 className="text-lg font-bold">{title}</h2>

      {dayTasks.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">لا مهام في هذا اليوم.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {dayTasks.map((task) => (
            <li
              key={task.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background p-2.5"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={task.done}
                aria-label={`إنجاز: ${task.title}`}
                onClick={() => onToggle(task.id)}
                className={cn(
                  "flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                  task.done
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input hover:bg-muted",
                )}
              >
                {task.done && <Check className="size-5" />}
              </button>
              <div className="min-w-0">
                <p className={cn("truncate font-medium", task.done && "text-muted-foreground line-through")}>
                  {task.title}
                </p>
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  {task.time && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {formatClockTime(task.time)}
                    </span>
                  )}
                  {task.carried && !task.done && <span className="text-medium">مُرحّلة من يوم سابق</span>}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`حذف: ${task.title}`}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => onRemove(task.id)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {canAdd && (
        <form onSubmit={submit} className="mt-4 space-y-2" noValidate>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              aria-label="مهمة جديدة"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="مهمة جديدة، مثل: حل تمارين الفصل الثاني"
              maxLength={100}
              className="h-11 bg-background"
            />
            <Input
              aria-label="وقت المهمة"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="h-11 w-28 bg-background"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" variant="secondary" className="h-11 w-full">
            <Plus />
            أضف المهمة
          </Button>
        </form>
      )}
    </section>
  );
}
