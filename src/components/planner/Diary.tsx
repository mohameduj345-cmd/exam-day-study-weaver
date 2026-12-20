import { useEffect, useRef, useState, type FormEvent } from "react";
import { BookLock, ChevronLeft, ChevronRight, KeyRound, Lock } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  MIN_CODE_LENGTH,
  createDiary,
  openDiary,
  sealDiary,
  type OpenDiary,
  type Sealed,
} from "@/lib/diary-crypto";
import { addDays, fromISO } from "@/lib/planner";

const STORAGE_KEY = "haneen:diary:v1";
const dateFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function readSealed(): Sealed | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Sealed | null;
    return saved && saved.salt && saved.iv && saved.data ? saved : null;
  } catch {
    return null;
  }
}

export function Diary({ today }: { today: string }) {
  // undefined while the device storage has not been read yet.
  const [sealed, setSealed] = useState<Sealed | null | undefined>(undefined);
  const [diary, setDiary] = useState<OpenDiary | null>(null);
  const [changingCode, setChangingCode] = useState(false);

  useEffect(() => setSealed(readSealed()), []);

  async function save(next: OpenDiary) {
    setDiary(next);
    const packed = await sealDiary(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(packed));
      setSealed(packed);
    } catch {
      // Storage full or blocked: the text stays until the page closes.
    }
  }

  if (sealed === undefined) {
    return <div className="mx-auto h-96 max-w-sm animate-pulse rounded-2xl bg-muted" />;
  }

  if (!diary || changingCode) {
    return (
      <Cover
        mode={changingCode ? "change" : sealed ? "locked" : "setup"}
        onSubmit={async (code) => {
          if (changingCode && diary) {
            await save(await createDiary(code, diary.entries));
            setChangingCode(false);
            return true;
          }
          if (!sealed) {
            await save(await createDiary(code));
            return true;
          }
          const opened = await openDiary(code, sealed);
          if (!opened) return false;
          setDiary(opened);
          return true;
        }}
        onCancel={changingCode ? () => setChangingCode(false) : undefined}
        onErase={
          sealed && !changingCode
            ? () => {
                window.localStorage.removeItem(STORAGE_KEY);
                setSealed(null);
              }
            : undefined
        }
      />
    );
  }

  return (
    <OpenBook
      today={today}
      diary={diary}
      onWrite={(date, text) => {
        const entries = { ...diary.entries };
        if (text) entries[date] = text;
        else delete entries[date];
        void save({ ...diary, entries });
      }}
      onLock={() => setDiary(null)}
      onChangeCode={() => setChangingCode(true)}
    />
  );
}

interface CoverProps {
  mode: "setup" | "locked" | "change";
  /** Resolves to false when the code is wrong. */
  onSubmit: (code: string) => Promise<boolean>;
  onCancel: (() => void) | undefined;
  onErase: (() => void) | undefined;
}

function Cover({ mode, onSubmit, onCancel, onErase }: CoverProps) {
  const [code, setCode] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const choosing = mode !== "locked";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (choosing && code.length < MIN_CODE_LENGTH)
      return setError(`الرمز يجب ألا يقل عن ${MIN_CODE_LENGTH} خانات.`);
    if (choosing && code !== repeat) return setError("الرمزان غير متطابقين.");
    setBusy(true);
    setError("");
    const ok = await onSubmit(code);
    setBusy(false);
    if (!ok) setError("الرمز غير صحيح.");
    setCode("");
    setRepeat("");
  }

  return (
    <div className="mx-auto max-w-sm">
      <form
        onSubmit={submit}
        noValidate
        className="book-cover relative flex min-h-[30rem] flex-col items-center justify-center gap-5 rounded-s-md rounded-e-2xl border border-primary/40 p-8 pe-12 text-center shadow-paper"
      >
        <span aria-hidden="true" className="absolute inset-y-0 end-0 w-6 rounded-e-2xl border-s border-primary/30 bg-primary/10" />
        <span aria-hidden="true" className="absolute inset-3 end-9 rounded-md border border-primary/25" />
        <BookLock className="relative size-12 text-primary" />
        <h2 className="relative font-display text-5xl font-bold text-primary">مذكراتي</h2>
        <p className="relative text-sm text-muted-foreground">
          {mode === "setup" && "اختر رمزاً سرياً لا يفتح الدفتر إلا به."}
          {mode === "locked" && "اكتب رمزك لتفتح الدفتر."}
          {mode === "change" && "اختر الرمز الجديد."}
        </p>
        <div className="relative w-full space-y-2">
          <Input
            aria-label={choosing ? "الرمز السري الجديد" : "الرمز السري"}
            type="password"
            autoComplete={choosing ? "new-password" : "current-password"}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="الرمز السري"
            className="h-12 bg-background text-center text-lg tracking-widest"
          />
          {choosing && (
            <Input
              aria-label="أعد كتابة الرمز"
              type="password"
              autoComplete="new-password"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              placeholder="أعد كتابة الرمز"
              className="h-12 bg-background text-center text-lg tracking-widest"
            />
          )}
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
            <KeyRound />
            {mode === "locked" ? "افتح الدفتر" : "احفظ الرمز"}
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" className="h-11 w-full" onClick={onCancel}>
              تراجع
            </Button>
          )}
        </div>
        {choosing && (
          <p className="relative text-xs leading-relaxed text-muted-foreground">
            احفظ رمزك جيداً: مذكراتك مشفّرة به، وإن نسيته فلا يمكن لأحد استرجاعها.
          </p>
        )}
      </form>

      {onErase && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="mx-auto mt-3 flex text-muted-foreground">
              نسيت الرمز؟
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>حذف الدفتر والبدء من جديد؟</AlertDialogTitle>
              <AlertDialogDescription>
                لا يمكن فتح المذكرات بدون رمزها. الحل الوحيد هو حذف كل ما كتبته نهائياً وبدء دفتر جديد
                برمز جديد.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>تراجع</AlertDialogCancel>
              <AlertDialogAction onClick={onErase}>احذف مذكراتي</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

interface OpenBookProps {
  today: string;
  diary: OpenDiary;
  onWrite: (date: string, text: string) => void;
  onLock: () => void;
  onChangeCode: () => void;
}

function OpenBook({ today, diary, onWrite, onLock, onChangeCode }: OpenBookProps) {
  const [date, setDate] = useState(today);
  const [text, setText] = useState(diary.entries[today] ?? "");
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<{ date: string; text: string } | null>(null);
  const write = useRef(onWrite);
  write.current = onWrite;

  function flush() {
    window.clearTimeout(timer.current);
    if (pending.current) write.current(pending.current.date, pending.current.text);
    pending.current = null;
  }

  // Nothing typed is lost when the book is closed or the page is left.
  useEffect(() => flush, []);

  function type(value: string) {
    setText(value);
    pending.current = { date, text: value };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 500);
  }

  function goTo(next: string) {
    if (next > today) return;
    const typed = pending.current;
    flush();
    setDate(next);
    setText(typed && typed.date === next ? typed.text : (diary.entries[next] ?? ""));
  }

  const written = Object.keys(diary.entries)
    .filter((d) => d !== date)
    .sort()
    .reverse();

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-3xl font-bold text-primary">مذكراتي</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onChangeCode}>
            <KeyRound />
            غيّر الرمز
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              flush();
              onLock();
            }}
          >
            <Lock />
            أغلق الدفتر
          </Button>
        </div>
      </div>

      <div className="book-cover rounded-2xl border border-primary/40 p-2 shadow-paper sm:p-3">
        <div className="grid overflow-hidden rounded-xl lg:grid-cols-2">
          <article className="bg-silver p-5 text-primary-foreground sm:p-7 lg:shadow-[inset_-18px_0_24px_-18px_oklch(0_0_0/0.55)]">
            <div className="flex items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="اليوم السابق"
                className="hover:bg-primary-foreground/10 hover:text-primary-foreground"
                onClick={() => goTo(addDays(date, -1))}
              >
                <ChevronRight />
              </Button>
              <h3 className="text-center font-bold" data-testid="diary-date">
                {dateFormat.format(fromISO(date))}
              </h3>
              <Button
                variant="ghost"
                size="icon"
                aria-label="اليوم التالي"
                className="hover:bg-primary-foreground/10 hover:text-primary-foreground"
                disabled={date >= today}
                onClick={() => goTo(addDays(date, 1))}
              >
                <ChevronLeft />
              </Button>
            </div>
            <textarea
              aria-label="مذكرة اليوم"
              value={text}
              onChange={(e) => type(e.target.value)}
              placeholder="اكتب ما في خاطرك…"
              maxLength={20_000}
              className="paper-lines mt-3 block min-h-96 w-full resize-none bg-transparent text-lg leading-8 placeholder:text-primary-foreground/50 focus-visible:outline-hidden"
            />
          </article>

          <aside className="border-t border-primary-foreground/20 bg-silver p-5 text-primary-foreground sm:p-7 lg:border-t-0 lg:shadow-[inset_18px_0_24px_-18px_oklch(0_0_0/0.55)]">
            <h3 className="font-bold">صفحات سابقة</h3>
            {written.length === 0 ? (
              <p className="mt-3 text-sm opacity-70">لم تكتب في أيام أخرى بعد.</p>
            ) : (
              <ul className="mt-3 max-h-96 space-y-1 overflow-y-auto">
                {written.map((d) => (
                  <li key={d}>
                    <button
                      type="button"
                      onClick={() => goTo(d)}
                      className={cn(
                        "w-full cursor-pointer rounded-lg px-3 py-2 text-start transition-colors hover:bg-primary-foreground/10 focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:outline-hidden",
                      )}
                    >
                      <span className="block text-sm font-bold">{dateFormat.format(fromISO(d))}</span>
                      <span className="block truncate text-sm opacity-70">{diary.entries[d]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
