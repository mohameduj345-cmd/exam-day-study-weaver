import { cn } from "@/lib/utils";

const BEAT = "l14 0 l5 -5 l5 5 l8 0 l4 5 l7 -34 l7 44 l5 -15 l10 0 l7 -8 l8 8 l20 0";
const TRACE = `M0 36 ${Array.from({ length: 6 }, () => BEAT).join(" ")}`;

/** The heartbeat line of a monitor: a faint trace with a bright pulse running along it. */
export function EcgLine({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 56"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("h-10 w-full", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={TRACE} opacity={0.22} vectorEffect="non-scaling-stroke" />
      <path d={TRACE} pathLength={1000} className="ecg-pulse" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
