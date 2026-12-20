import { useEffect, useState } from "react";
import { Check, LocateFixed, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { EVENING, MORNING, type Dhikr } from "@/lib/adhkar";
import { CITIES, METHODS, formatTime, type City, type MethodKey } from "@/lib/prayer";
import type { PrayerSlot } from "@/lib/reminders";
import type { Settings } from "@/hooks/use-planner";

const ADHKAR_KEY = "haneen:adhkar:v1";
const MY_LOCATION = "موقعي الحالي";

interface Props {
  today: string;
  settings: Settings;
  slots: PrayerSlot[] | null;
  prayed: string[];
  onTogglePrayer: (key: string) => void;
  onSettings: (patch: Partial<Settings>) => void;
}

export function PrayerView({ today, settings, slots, prayed, onTogglePrayer, onSettings }: Props) {
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [nowMinutes, setNowMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  function chooseCity(name: string) {
    const city = CITIES.find((c) => c.name === name);
    if (!city) return;
    setLocationError("");
    onSettings({ city: { name: city.name, lat: city.lat, lng: city.lng }, method: city.method });
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      setLocationError("جهازك لا يتيح تحديد الموقع. اختر مدينتك من القائمة.");
      return;
    }
    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const city: City = {
          name: MY_LOCATION,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        onSettings({ city });
      },
      () => {
        setLocating(false);
        setLocationError("تعذّر تحديد موقعك. اختر مدينتك من القائمة.");
      },
      { timeout: 15_000, maximumAge: 24 * 60 * 60 * 1000 },
    );
  }

  const prayers = slots?.filter((s) => s.key !== "sunrise") ?? [];
  const next = prayers.find((p) => p.minutes > nowMinutes);
  const listed = settings.city && CITIES.some((c) => c.name === settings.city?.name);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      <section aria-labelledby="prayer-title" className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="prayer-title" className="text-lg font-bold">
            جدول الصلاة اليوم
          </h2>
          {prayers.length > 0 && (
            <span className="text-sm text-muted-foreground" data-testid="prayed-count">
              صلّيت {prayed.length} من 5
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Select value={listed ? (settings.city?.name ?? "") : ""} onValueChange={chooseCity}>
            <SelectTrigger aria-label="المدينة" className="h-11 bg-background" dir="rtl">
              <SelectValue
                placeholder={settings.city?.name === MY_LOCATION ? MY_LOCATION : "اختر مدينتك"}
              />
            </SelectTrigger>
            <SelectContent dir="rtl">
              {CITIES.map((c) => (
                <SelectItem key={c.name} value={c.name}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" className="h-11" onClick={useMyLocation} disabled={locating}>
            <LocateFixed />
            {locating ? "جارٍ…" : "موقعي"}
          </Button>
        </div>
        {locationError && (
          <p role="alert" className="mt-2 text-sm font-medium text-destructive">
            {locationError}
          </p>
        )}

        {!slots ? (
          <p className="mt-5 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            اختر مدينتك لتظهر أوقات الصلاة. تُحسب الأوقات على جهازك بلا إنترنت.
          </p>
        ) : (
          <>
            <ul className="mt-5 space-y-2">
              {slots.map((slot) => {
                const isPrayer = slot.key !== "sunrise";
                const done = prayed.includes(slot.key);
                return (
                  <li
                    key={slot.key}
                    className={cn(
                      "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-2.5",
                      next?.key === slot.key ? "border-primary bg-muted" : "border-border bg-background",
                      !isPrayer && "opacity-70",
                    )}
                  >
                    {isPrayer ? (
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={done}
                        aria-label={`صلّيت ${slot.label}`}
                        onClick={() => onTogglePrayer(slot.key)}
                        className={cn(
                          "flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                          done
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input hover:bg-muted",
                        )}
                      >
                        {done && <Check className="size-5" />}
                      </button>
                    ) : (
                      <span className="flex size-9 items-center justify-center text-muted-foreground">
                        <Minus className="size-4" />
                      </span>
                    )}
                    <span className="font-bold">
                      {slot.label}
                      {next?.key === slot.key && (
                        <span className="ms-2 text-xs font-medium text-muted-foreground">الصلاة القادمة</span>
                      )}
                    </span>
                    <span className="font-medium tabular-nums" dir="rtl">
                      {formatTime(slot.minutes)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 space-y-1.5">
              <span id="method-label" className="text-sm font-medium">
                طريقة الحساب
              </span>
              <Select
                value={settings.method}
                onValueChange={(value) => onSettings({ method: value as MethodKey })}
              >
                <SelectTrigger aria-labelledby="method-label" className="h-11 bg-background" dir="rtl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="rtl">
                  {METHODS.map((m) => (
                    <SelectItem key={m.key} value={m.key}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                الأوقات محسوبة فلكياً وقد تختلف دقيقة أو دقيقتين عن أذان مسجدك.
              </p>
            </div>
          </>
        )}
      </section>

      <Adhkar today={today} defaultEvening={nowMinutes >= 15 * 60} />
    </div>
  );
}

function Adhkar({ today, defaultEvening }: { today: string; defaultEvening: boolean }) {
  const [period, setPeriod] = useState<"morning" | "evening">(defaultEvening ? "evening" : "morning");
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(ADHKAR_KEY) ?? "null") as {
        date: string;
        counts: Record<string, number>;
      } | null;
      if (saved && saved.date === today) setCounts(saved.counts);
      else setCounts({});
    } catch {
      setCounts({});
    }
  }, [today]);

  function tap(dhikr: Dhikr) {
    const key = `${period}-${dhikr.id}`;
    const next = { ...counts, [key]: Math.min(dhikr.count, (counts[key] ?? 0) + 1) };
    setCounts(next);
    try {
      window.localStorage.setItem(ADHKAR_KEY, JSON.stringify({ date: today, counts: next }));
    } catch {
      // The count still works for this visit.
    }
  }

  const list = period === "morning" ? MORNING : EVENING;
  const finished = list.filter((d) => (counts[`${period}-${d.id}`] ?? 0) >= d.count).length;

  return (
    <section aria-labelledby="adhkar-title" className="rounded-2xl border border-border bg-card p-5 shadow-paper">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="adhkar-title" className="text-lg font-bold">
          الأذكار
        </h2>
        <div role="group" aria-label="وقت الأذكار" className="flex gap-1 rounded-full bg-muted p-1">
          {(["morning", "evening"] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                "h-9 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {p === "morning" ? "أذكار الصباح" : "أذكار المساء"}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground" data-testid="adhkar-progress">
        أتممت {finished} من {list.length}
      </p>

      <ul className="mt-4 space-y-3">
        {list.map((dhikr) => {
          const said = counts[`${period}-${dhikr.id}`] ?? 0;
          const done = said >= dhikr.count;
          return (
            <li key={dhikr.id}>
              <button
                type="button"
                onClick={() => tap(dhikr)}
                aria-label={`${dhikr.title ?? dhikr.text.slice(0, 30)}: ${said} من ${dhikr.count}`}
                className={cn(
                  "w-full cursor-pointer rounded-xl border p-4 text-start transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                  done ? "border-border bg-muted text-muted-foreground" : "border-border bg-background hover:bg-muted",
                )}
              >
                {dhikr.title && <span className="mb-1 block text-xs font-bold text-muted-foreground">{dhikr.title}</span>}
                <span className="block text-base leading-loose">{dhikr.text}</span>
                <span className="mt-3 flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">
                    {dhikr.count === 1 ? "مرة واحدة" : `${dhikr.count} مرات`}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium tabular-nums",
                      done ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                    )}
                  >
                    {done && <Check className="size-4" />}
                    {said} / {dhikr.count}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
