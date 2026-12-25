import { useState, type FormEvent } from "react";
import { Check, Flame, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { HABIT_IDEAS, habitStreak, type Habit, type HabitLog } from "@/lib/habits";
import { formatClockTime } from "@/lib/prayer";

interface Props {
  today: string;
  habits: Habit[];
  log: HabitLog;
  onAdd: (title: string, time: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}

/** The user's own daily routine, such as exercise: the same list every day. */
export function HabitsCard({ today, habits, log, onAdd, onToggle, onRemove }: Props) {
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const doneToday = log[today] ?? [];
  const ideas = HABIT_IDEAS.filter((idea) => !habits.some((h) => h.title === idea));

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = title.trim();
    if (!name) return;
    onAdd(name, time);
    setTitle("");
    setTime("");
  }

  return (
    <section aria-labelledby="habits-title" className="rounded-2xl border border-border bg-card p-5 shadow-paper">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="habits-title" className="text-lg font-bold">
          مهامي اليومية
        </h2>
        {habits.length > 0 && (
          <span className="text-sm text-muted-foreground" data-testid="habits-count">
            أنجزت {habits.filter((h) => doneToday.includes(h.id)).length} من {habits.length}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">عادات تتكرر كل يوم، مثل الرياضة. علّمها كلما أنجزتها.</p>

      {habits.length > 0 && (
        <ul className="mt-4 space-y-2">
          {habits.map((habit) => {
            const done = doneToday.includes(habit.id);
            const streak = habitStreak(log, habit.id, today);
            return (
              <li
                key={habit.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl border border-border bg-background p-2.5"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={`أنجزت ${habit.title}`}
                  onClick={() => onToggle(habit.id)}
                  className={cn(
                    "flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                    done ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-muted",
                  )}
                >
                  {done && <Check className="size-5" />}
                </button>
                <span className="min-w-0">
                  <span className={cn("block truncate font-medium", done && "text-muted-foreground line-through")}>
                    {habit.title}
                  </span>
                  {habit.time && <span className="block text-xs text-muted-foreground">{formatClockTime(habit.time)}</span>}
                </span>
                <span
                  className={cn("inline-flex items-center gap-1 text-sm tabular-nums", streak > 0 ? "text-medium" : "text-muted-foreground")}
                  title="أيام متتالية"
                >
                  <Flame className="size-4" />
                  {streak}
                </span>
                <Button variant="ghost" size="icon" aria-label={`احذف ${habit.title}`} onClick={() => onRemove(habit.id)}>
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={submit} className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <Input
          aria-label="مهمة يومية جديدة"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: ممارسة الرياضة"
          maxLength={60}
          className="col-span-2 h-11 bg-background sm:col-span-1"
        />
        <Input
          aria-label="وقت المهمة اليومية (اختياري)"
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="h-11 bg-background"
        />
        <Button type="submit" className="h-11">
          <Plus />
          أضف
        </Button>
      </form>
      {ideas.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {ideas.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => onAdd(idea, "")}
              className="cursor-pointer rounded-full border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
            >
              + {idea}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
