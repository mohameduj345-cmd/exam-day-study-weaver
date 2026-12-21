import { useEffect, useState, type FormEvent } from "react";
import { Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { DIFFICULTY_LABEL, daysLeft, type Difficulty, type Subject } from "@/lib/planner";
import type { SubjectInput } from "@/hooks/use-planner";

const LEVELS: { value: Difficulty; active: string }[] = [
  { value: "easy", active: "border-easy bg-easy-soft text-easy" },
  { value: "medium", active: "border-medium bg-medium-soft text-medium" },
  { value: "hard", active: "border-hard bg-hard-soft text-hard" },
];

interface Props {
  editing: Subject | null;
  today: string;
  onSave: (input: SubjectInput, editId?: string) => void;
  onCancelEdit: () => void;
}

export function SubjectForm({ editing, today, onSave, onCancelEdit }: Props) {
  const [name, setName] = useState("");
  const [lessons, setLessons] = useState("");
  const [days, setDays] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [time, setTime] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    setName(editing.name);
    setLessons(String(Math.max(1, editing.total - editing.completed)));
    setDays(String(Math.max(1, daysLeft(editing, today))));
    setDifficulty(editing.difficulty);
    setTime(editing.time);
    setError("");
  }, [editing, today]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const cleanName = name.trim().slice(0, 60);
    const lessonCount = Number(lessons);
    const dayCount = Number(days);
    if (!cleanName) return setError("اكتب اسم المادة.");
    if (!Number.isInteger(lessonCount) || lessonCount < 1 || lessonCount > 500)
      return setError("عدد الدروس يجب أن يكون رقماً بين 1 و 500.");
    if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 365)
      return setError("الأيام المتبقية يجب أن تكون رقماً بين 1 و 365.");
    onSave({ name: cleanName, lessons: lessonCount, days: dayCount, difficulty, time, items: [] }, editing?.id);
    setError("");
    setName("");
    setLessons("");
    // Days stay filled in: subjects often share one exam period.
    if (editing) onCancelEdit();
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-border bg-card p-5 shadow-paper"
      noValidate
    >
      <h2 className="text-lg font-bold">{editing ? "تعديل المادة" : "أضف مادة متراكمة"}</h2>
      <div className="mt-4 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="subject-name">اسم المادة</Label>
          <Input
            id="subject-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: الفيزياء"
            maxLength={60}
            className="h-11 bg-background"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="subject-lessons">الدروس المتراكمة</Label>
            <Input
              id="subject-lessons"
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              value={lessons}
              onChange={(e) => setLessons(e.target.value)}
              placeholder="12"
              className="h-11 bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subject-days">الأيام المتبقية</Label>
            <Input
              id="subject-days"
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="10"
              className="h-11 bg-background"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <span id="difficulty-label" className="text-sm font-medium">
            مدى الصعوبة
          </span>
          <div role="group" aria-labelledby="difficulty-label" className="grid grid-cols-3 gap-2">
            {LEVELS.map((level) => (
              <button
                key={level.value}
                type="button"
                aria-pressed={difficulty === level.value}
                onClick={() => setDifficulty(level.value)}
                className={cn(
                  "h-11 cursor-pointer rounded-lg border text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                  difficulty === level.value
                    ? level.active
                    : "border-border bg-background text-muted-foreground hover:bg-muted",
                )}
              >
                {DIFFICULTY_LABEL[level.value]}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="subject-time">وقت مذاكرتها يومياً (اختياري)</Label>
          <Input
            id="subject-time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="h-11 w-36 bg-background"
          />
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button type="submit" className="h-11 flex-1 text-base">
            {editing ? <Save /> : <Plus />}
            {editing ? "حفظ التعديل" : "أضف ووزّع"}
          </Button>
          {editing && (
            <Button type="button" variant="outline" className="h-11" onClick={onCancelEdit}>
              <X />
              إلغاء
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
