import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MECCAN, SURAH_NAMES, SURAH_VERSES } from "@/lib/quran-index";
import {
  PORTIONS_PER_WEEK,
  loadQuran,
  portionFor,
  portionLabel,
  portionVerses,
  surahName,
  surahVerses,
  type Portion,
  type Verse,
} from "@/lib/quran";
import { PRAYER_KEYS } from "@/lib/prayer";

export const PRAYER_NAMES: Record<string, string> = {
  fajr: "الفجر",
  dhuhr: "الظهر",
  asr: "العصر",
  maghrib: "المغرب",
  isha: "العشاء",
};

const arabicNumber = new Intl.NumberFormat("ar-EG");

function useQuran() {
  const [quran, setQuran] = useState<string[][] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    loadQuran()
      .then((text) => alive && setQuran(text))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);
  return { quran, failed };
}

function Verses({ verses }: { verses: Verse[] }) {
  const groups: Verse[][] = [];
  for (const verse of verses) {
    const last = groups[groups.length - 1];
    if (last && last[0]?.surah === verse.surah) last.push(verse);
    else groups.push([verse]);
  }
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group[0]?.surah}>
          <h3 className="monitor-grid rounded-xl border border-primary/40 bg-card py-2 text-center font-display text-2xl font-bold text-primary">
            سورة {surahName(group[0]?.surah ?? 1)}
          </h3>
          <p className="mt-4 text-justify font-quran text-2xl leading-[2.7] sm:text-3xl sm:leading-[2.7]">
            {group.map((verse) => (
              <span key={verse.verse}>
                {verse.text}{" "}
                <span className="text-xl text-muted-foreground">﴿{arabicNumber.format(verse.verse)}﴾</span>{" "}
              </span>
            ))}
          </p>
        </section>
      ))}
    </div>
  );
}

interface ReaderProps {
  title: string;
  subtitle: string;
  pick: (quran: string[][]) => Verse[];
  /** Set for a reading of the weekly plan: shows its tick. */
  done?: boolean;
  onToggle?: () => void;
  onClose: () => void;
}

/** A page of the Quran that covers the screen. */
export function QuranReader({ title, subtitle, pick, done, onToggle, onClose }: ReaderProps) {
  const { quran, failed } = useQuran();
  const verses = useMemo(() => (quran ? pick(quran) : []), [quran, pick]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
        <div className="sticky top-0 z-10 -mx-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur-sm">
          <div className="min-w-0">
            <p className="truncate font-bold">{title}</p>
            <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <Button variant="outline" onClick={onClose}>
            <ArrowRight />
            رجوع
          </Button>
        </div>
        <div className="pt-6">
          {failed ? (
            <p role="alert" className="rounded-xl border border-dashed border-border p-5 text-muted-foreground">
              تعذّر فتح نص القرآن. افتح حنين مرة واحدة وأنت متصل بالإنترنت ليُحفظ على جهازك.
            </p>
          ) : !quran ? (
            <div className="h-64 animate-pulse rounded-2xl bg-muted" aria-label="جارٍ فتح المصحف" />
          ) : (
            <Verses verses={verses} />
          )}
        </div>
        {onToggle && quran && (
          <Button className="mt-8 h-14 w-full text-lg" variant={done ? "outline" : "default"} onClick={onToggle}>
            <Check />
            {done ? "قرأت هذا الورد — اضغط للتراجع" : "أتممت قراءة هذا الورد"}
          </Button>
        )}
      </div>
    </div>
  );
}

interface WirdProps {
  today: string;
  wirdDone: string[];
  weekDone: number;
  onToggleWird: (prayer: string) => void;
}

export function PortionReader({ portion, prayer, done, onToggle, onClose }: { portion: Portion; prayer: string; done: boolean; onToggle: () => void; onClose: () => void }) {
  const pick = useMemo(() => (quran: string[][]) => portionVerses(quran, portion), [portion]);
  return (
    <QuranReader
      title={`ورد صلاة ${PRAYER_NAMES[prayer] ?? ""}`}
      subtitle={portionLabel(portion)}
      pick={pick}
      done={done}
      onToggle={onToggle}
      onClose={onClose}
    />
  );
}

/** How much of the weekly reading is done. */
export function WeekProgress({ weekDone }: { weekDone: number }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground" data-testid="wird-week">
        ختمة هذا الأسبوع: {weekDone} من {PORTIONS_PER_WEEK} ورداً
      </p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(weekDone / PORTIONS_PER_WEEK) * 100}%` }} />
      </div>
    </div>
  );
}

/** The whole Quran, saved on the device, with today's five readings on top. */
export function QuranView({ today, wirdDone, weekDone, onToggleWird }: WirdProps) {
  const [reading, setReading] = useState<string | null>(null);
  const [surah, setSurah] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const portion = reading ? portionFor(today, reading) : null;
  const pickSurah = useMemo(() => (quran: string[][]) => surahVerses(quran, surah ?? 1), [surah]);
  const shown = SURAH_NAMES.map((name, i) => ({ name, number: i + 1 })).filter((s) => s.name.includes(query.trim()));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section aria-labelledby="wird-title" className="monitor-grid rounded-2xl border border-border bg-card p-5 shadow-paper">
        <h2 id="wird-title" className="font-display text-3xl font-bold text-primary">
          ورد اليوم
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          القرآن مقسّم على 35 ورداً: ورد بعد كل صلاة، من فجر السبت إلى عشاء الجمعة، فتختمه كل أسبوع.
        </p>
        <div className="mt-3">
          <WeekProgress weekDone={weekDone} />
        </div>
        <ul className="mt-4 space-y-2">
          {PRAYER_KEYS.map((key) => {
            const p = portionFor(today, key);
            if (!p) return null;
            const done = wirdDone.includes(key);
            return (
              <li key={key} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background p-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={`قرأت ورد ${PRAYER_NAMES[key]}`}
                  onClick={() => onToggleWird(key)}
                  className={cn(
                    "flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                    done ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-muted",
                  )}
                >
                  {done && <Check className="size-5" />}
                </button>
                <span className="min-w-0">
                  <span className="block font-bold">بعد {PRAYER_NAMES[key]}</span>
                  <span className="block truncate text-sm text-muted-foreground">{portionLabel(p)}</span>
                </span>
                <Button variant="outline" onClick={() => setReading(key)}>
                  <BookOpen />
                  اقرأ
                </Button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="mushaf-title" className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <h2 id="mushaf-title" className="text-lg font-bold">
          القرآن الكريم
        </h2>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
          <Input
            aria-label="ابحث عن سورة"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن سورة"
            className="h-11 bg-background ps-9"
          />
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {shown.map((s) => (
            <li key={s.number}>
              <button
                type="button"
                onClick={() => setSurah(s.number)}
                className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background p-2.5 text-start transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-muted text-sm font-bold tabular-nums">{s.number}</span>
                <span className="font-display text-xl font-bold">{s.name}</span>
                <span className="text-xs text-muted-foreground">
                  {MECCAN[s.number - 1] ? "مكية" : "مدنية"} · {SURAH_VERSES[s.number - 1]} آية
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {reading && portion && (
        <PortionReader
          portion={portion}
          prayer={reading}
          done={wirdDone.includes(reading)}
          onToggle={() => onToggleWird(reading)}
          onClose={() => setReading(null)}
        />
      )}
      {surah !== null && (
        <QuranReader
          title={`سورة ${surahName(surah)}`}
          subtitle={`${MECCAN[surah - 1] ? "مكية" : "مدنية"} · ${SURAH_VERSES[surah - 1]} آية`}
          pick={pickSurah}
          onClose={() => setSurah(null)}
        />
      )}
    </div>
  );
}
