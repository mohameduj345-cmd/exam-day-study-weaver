import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, Save, Table2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  DIFFICULTY_LABEL,
  SUBJECT_PRESETS,
  branchSuggestions,
  daysLabel,
  daysLeft,
  lessonsLabel,
  type Difficulty,
  type StudyItem,
  type Subject,
} from "@/lib/planner";
import type { SubjectInput } from "@/hooks/use-planner";

const LEVELS: { value: Difficulty; active: string }[] = [
  { value: "easy", active: "border-easy bg-easy-soft text-easy" },
  { value: "medium", active: "border-medium bg-medium-soft text-medium" },
  { value: "hard", active: "border-hard bg-hard-soft text-hard" },
];
const MAX_ITEMS = 200;
const chip =
  "h-9 cursor-pointer rounded-full border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "border-border bg-background text-muted-foreground hover:bg-muted";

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
  const [items, setItems] = useState<StudyItem[]>([]);
  const [itemName, setItemName] = useState("");
  const [branch, setBranch] = useState("");
  const [homework, setHomework] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const branches = branchSuggestions(name);

  useEffect(() => {
    if (!editing) return;
    setName(editing.name);
    setLessons(String(Math.max(1, editing.total - editing.completed)));
    setDays(String(Math.max(1, daysLeft(editing, today))));
    setDifficulty(editing.difficulty);
    setTime(editing.time);
    setItems(editing.items?.slice(editing.completed) ?? []);
    setItemName("");
    setError("");
    setNotice("");
  }, [editing, today]);

  function draftItem(): StudyItem | null {
    const clean = itemName.trim().slice(0, 80);
    return clean ? { name: clean, branch: branch.trim().slice(0, 30), homework } : null;
  }

  function addItem() {
    const item = draftItem();
    if (!item) return setError("اكتب اسم الدرس أو الواجب أولاً.");
    if (items.length >= MAX_ITEMS) return setError(`أقصى عدد ${MAX_ITEMS} درس للمادة.`);
    setItems([...items, item]);
    setItemName("");
    setHomework(false);
    setError("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const cleanName = name.trim().slice(0, 60);
    // A lesson still in the box is counted, so nothing typed is lost.
    const draft = draftItem();
    const named = draft ? [...items, draft] : items;
    const lessonCount = named.length > 0 ? named.length : Number(lessons);
    const dayCount = Number(days);
    if (!cleanName) return setError("اكتب اسم المادة.");
    if (!Number.isInteger(lessonCount) || lessonCount < 1 || lessonCount > 500)
      return setError("اكتب أسماء الدروس، أو عددها برقم بين 1 و 500.");
    if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 365)
      return setError("الأيام المتبقية يجب أن تكون رقماً بين 1 و 365.");
    onSave(
      { name: cleanName, lessons: lessonCount, days: dayCount, difficulty, time, items: named },
      editing?.id,
    );
    setNotice(`تم التوزيع: ${lessonsLabel(lessonCount)} من ${cleanName} على ${daysLabel(dayCount)}.`);
    setError("");
    setName("");
    setLessons("");
    setItems([]);
    setItemName("");
    setBranch("");
    setHomework(false);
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
          <div className="flex flex-wrap gap-2" role="group" aria-label="موادّك الأربع">
            {SUBJECT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={name === preset}
                onClick={() => {
                  setName(preset);
                  setBranch("");
                }}
                className={cn(chip, name === preset ? chipOn : chipOff)}
              >
                {preset}
              </button>
            ))}
          </div>
          <Input
            id="subject-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="أو اكتب اسم مادة أخرى"
            maxLength={60}
            className="h-11 bg-background"
          />
        </div>

        <fieldset className="space-y-3 rounded-xl border border-border p-3">
          <legend className="px-1 text-sm font-medium">الدروس والواجبات المتراكمة</legend>
          {items.length > 0 && (
            <ol className="space-y-1.5" aria-label="الدروس المضافة">
              {items.map((item, index) => (
                <li
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {index + 1}. {item.homework ? "واجب: " : ""}
                      {item.name}
                    </span>
                    {item.branch && <span className="text-xs text-muted-foreground">{item.branch}</span>}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`حذف ${item.name}`}
                    onClick={() => setItems(items.filter((_, i) => i !== index))}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ol>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="item-name">اسم الدرس أو الواجب</Label>
            <Input
              id="item-name"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                addItem();
              }}
              placeholder="مثال: المبتدأ والخبر"
              maxLength={80}
              className="h-11 bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-branch">الفرع (اختياري)</Label>
            {branches.length > 0 && (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="فروع المادة">
                {branches.map((b) => (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={branch === b}
                    onClick={() => setBranch(branch === b ? "" : b)}
                    className={cn(chip, branch === b ? chipOn : chipOff)}
                  >
                    {b}
                  </button>
                ))}
              </div>
            )}
            <Input
              id="item-branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="مثال: نحو"
              maxLength={30}
              className="h-11 bg-background"
            />
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
            <button
              type="button"
              aria-pressed={homework}
              onClick={() => setHomework(!homework)}
              className={cn(chip, "h-11", homework ? chipOn : chipOff)}
            >
              واجب
            </button>
            <Button type="button" variant="outline" className="h-11" onClick={addItem}>
              <Plus />
              أضف إلى القائمة
            </Button>
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="subject-lessons">عدد الدروس</Label>
            {items.length > 0 ? (
              <p className="flex h-11 items-center rounded-md bg-muted px-3 text-sm font-medium" data-testid="named-count">
                {lessonsLabel(items.length)}
              </p>
            ) : (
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
            )}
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
        {items.length === 0 && (
          <p className="text-xs text-muted-foreground">
            إن لم تكتب أسماء الدروس يكفي عددها، وتظهر في الجدول بأرقامها.
          </p>
        )}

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
        {notice && (
          <div role="status" className="space-y-2 rounded-xl border border-easy bg-easy-soft p-3 text-sm font-medium text-easy">
            <p>{notice}</p>
            <Button asChild variant="outline" className="h-10 w-full text-foreground">
              <Link to="/" search={{ tab: "table" }}>
                <Table2 />
                اعرض جدول التوزيع
              </Link>
            </Button>
          </div>
        )}
      </div>
    </form>
  );
}
