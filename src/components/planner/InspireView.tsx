import { HeartPulse, Lightbulb, Trophy } from "lucide-react";
import { QUOTES, STORIES, TIPS, pickForDate } from "@/lib/tips";
import { EcgLine } from "./Ecg";

/** One line of encouragement a day, shown like a reading on the monitor. */
export function DailyQuote({ today }: { today: string }) {
  return (
    <figure className="monitor-grid monitor-scan rounded-2xl border border-border bg-card p-5 text-center shadow-paper">
      <figcaption className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <HeartPulse className="heart-beat size-4 text-primary" />
        جرعة اليوم
      </figcaption>
      <blockquote className="mt-2 text-xl leading-relaxed font-bold" data-testid="daily-quote">
        {pickForDate(QUOTES, today)}
      </blockquote>
    </figure>
  );
}

/** Study tips, encouragement and stories of people who made it; all saved on the device. */
export function InspireView({ today }: { today: string }) {
  const tip = pickForDate(TIPS, today);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <DailyQuote today={today} />

      {tip && (
        <section className="rounded-2xl border border-primary/40 bg-card p-5 shadow-paper">
          <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Lightbulb className="size-5 text-medium" />
            نصيحة اليوم
          </h2>
          <p className="mt-2 text-xl font-bold">{tip.title}</p>
          <p className="mt-1 leading-relaxed text-muted-foreground">{tip.body}</p>
        </section>
      )}

      <section aria-labelledby="quotes-title" className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <h2 id="quotes-title" className="text-lg font-bold">
          عبارات تحفيزية
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {QUOTES.map((quote) => (
            <li key={quote} className="rounded-xl border border-border bg-background p-3 leading-relaxed">
              {quote}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="stories-title" className="space-y-3">
        <h2 id="stories-title" className="flex items-center gap-2 text-lg font-bold">
          <Trophy className="size-5 text-medium" />
          قصص نجاح ملهمة
        </h2>
        {STORIES.map((story) => (
          <details key={story.name} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-paper">
            <summary className="cursor-pointer list-none p-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden">
              <span className="block font-display text-2xl font-bold text-primary">{story.name}</span>
              <span className="block text-sm text-muted-foreground">{story.title} · اضغط لتقرأ القصة</span>
            </summary>
            <div className="rise-in px-5 pb-5">
              <EcgLine className="mb-3 h-8 text-primary" />
              <p className="leading-loose">{story.body}</p>
              <p className="mt-3 rounded-xl bg-muted p-3 font-medium">الدرس: {story.lesson}</p>
            </div>
          </details>
        ))}
      </section>

      <section aria-labelledby="tips-title" className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <h2 id="tips-title" className="text-lg font-bold">
          نصائح المذاكرة
        </h2>
        <ul className="mt-3 space-y-2">
          {TIPS.map((item) => (
            <li key={item.title} className="rounded-xl border border-border bg-background p-3">
              <p className="font-bold">{item.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
