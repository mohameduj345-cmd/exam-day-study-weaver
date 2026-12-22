import { HeartPulse } from "lucide-react";
import { EcgLine } from "./Ecg";

interface Props {
  /** Share of all backlog lessons already finished, 0 to 100. */
  percent: number;
  remaining: number;
  /** Days until the nearest exam; null when there is none. */
  examIn: number | null;
}

/** Progress shown like the vital signs on an operating-room monitor. */
export function Vitals({ percent, remaining, examIn }: Props) {
  const readings = [
    { label: "نبض الإنجاز", value: `${percent}%`, id: "vital-progress" },
    { label: "دروس متبقية", value: String(remaining), id: "vital-remaining" },
    { label: "أقرب امتحان", value: examIn === null ? "—" : examIn === 0 ? "اليوم" : `${examIn} ي`, id: "vital-exam" },
  ];
  return (
    <section
      aria-label="المؤشرات الحيوية لمذاكرتك"
      className="monitor-grid overflow-hidden rounded-2xl border border-border bg-card shadow-paper"
    >
      <div className="flex items-center gap-2 px-5 pt-4 text-sm font-medium text-muted-foreground">
        <HeartPulse className="heart-beat size-5 text-primary" />
        المؤشرات الحيوية
      </div>
      <EcgLine className="mt-1 h-14 text-primary" />
      <dl className="grid grid-cols-3 divide-x divide-x-reverse divide-border border-t border-border">
        {readings.map((r) => (
          <div key={r.id} className="p-3 text-center">
            <dt className="text-[11px] text-muted-foreground">{r.label}</dt>
            <dd className="mt-0.5 text-2xl font-bold tabular-nums" data-testid={r.id}>
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
