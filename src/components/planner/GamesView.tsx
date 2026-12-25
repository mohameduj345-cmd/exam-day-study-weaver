import { useEffect, useRef, useState } from "react";
import { ArrowRight, Brain, Calculator, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { playTone } from "@/lib/sound";

type Game = "pairs" | "math" | "sequence";
type Better = "high" | "low";

interface Props {
  scores: Record<string, number>;
  onScore: (game: string, value: number, better: Better) => void;
}

const GAMES = [
  { key: "pairs", title: "تطابق البطاقات", hint: "اقلب بطاقتين متشابهتين بأقل عدد من المحاولات.", icon: Brain, unit: "محاولة" },
  { key: "math", title: "حساب سريع", hint: "أجب عن أكبر عدد من المسائل في 45 ثانية.", icon: Calculator, unit: "إجابة" },
  { key: "sequence", title: "تذكّر التسلسل", hint: "احفظ ترتيب المربعات المضيئة وأعده.", icon: Grid3x3, unit: "مستوى" },
] as const;

const rand = (n: number) => Math.floor(Math.random() * n);

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rand(i + 1);
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

export function GamesView({ scores, onScore }: Props) {
  const [game, setGame] = useState<Game | null>(null);

  if (game) {
    const info = GAMES.find((g) => g.key === game);
    return (
      <div className="rise-in mx-auto max-w-xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-bold text-primary">{info?.title}</h2>
          <Button variant="outline" onClick={() => setGame(null)}>
            <ArrowRight />
            كل الألعاب
          </Button>
        </div>
        <section className="monitor-grid rounded-2xl border border-border bg-card p-5 shadow-paper">
          {game === "pairs" && <Pairs best={scores["pairs"]} onScore={(v) => onScore("pairs", v, "low")} />}
          {game === "math" && <QuickMath best={scores["math"]} onScore={(v) => onScore("math", v, "high")} />}
          {game === "sequence" && <Sequence best={scores["sequence"]} onScore={(v) => onScore("sequence", v, "high")} />}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="font-display text-3xl font-bold text-primary">ألعاب الذكاء</h2>
      <p className="mt-1 text-sm text-muted-foreground">استراحة قصيرة تنشّط عقلك بين جلستين. تعمل بلا إنترنت.</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-3">
        {GAMES.map(({ key, title, hint, icon: Icon, unit }) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => setGame(key)}
              className="monitor-scan h-full w-full cursor-pointer rounded-2xl border border-border bg-card p-5 text-start shadow-paper transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
            >
              <Icon className="size-9 text-primary" />
              <span className="mt-3 block text-lg font-bold">{title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{hint}</span>
              <span className="mt-3 block text-sm font-medium" data-testid={`best-${key}`}>
                {scores[key] === undefined ? "لم تلعب بعد" : `أفضل نتيجة: ${scores[key]} ${unit}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface GameProps {
  best: number | undefined;
  onScore: (value: number) => void;
}

const FACES = ["🫀", "🩺", "💉", "🧬", "🧠", "🦴", "💊", "🔬"];

function Pairs({ best, onScore }: GameProps) {
  const [cards, setCards] = useState(() => shuffle([...FACES, ...FACES]));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const won = matched.length === cards.length;

  function flip(i: number) {
    if (open.length === 2 || open.includes(i) || matched.includes(i)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    setMoves(moves + 1);
    const [a, b] = next as [number, number];
    if (cards[a] === cards[b]) {
      playTone(880, 0.15);
      const all = [...matched, a, b];
      setMatched(all);
      setOpen([]);
      if (all.length === cards.length) onScore(moves + 1);
    } else {
      window.setTimeout(() => setOpen([]), 700);
    }
  }

  function restart() {
    setCards(shuffle([...FACES, ...FACES]));
    setOpen([]);
    setMatched([]);
    setMoves(0);
  }

  return (
    <div className="text-center">
      <p className="text-sm text-muted-foreground" data-testid="pairs-moves">
        المحاولات: {moves}
        {best !== undefined && ` · أفضل نتيجة: ${best}`}
      </p>
      <div className="mx-auto mt-4 grid max-w-sm grid-cols-4 gap-2" dir="ltr">
        {cards.map((face, i) => {
          const shown = open.includes(i) || matched.includes(i);
          return (
            <button
              key={i}
              type="button"
              aria-label={shown ? face : `بطاقة ${i + 1}`}
              data-face={face}
              onClick={() => flip(i)}
              className={cn(
                "flex aspect-square cursor-pointer items-center justify-center rounded-xl border text-3xl transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                shown ? "border-primary bg-background [transform:rotateY(0deg)]" : "border-border bg-muted [transform:rotateY(180deg)]",
                matched.includes(i) && "opacity-60",
              )}
            >
              {shown ? face : ""}
            </button>
          );
        })}
      </div>
      {won && (
        <p role="status" className="mt-4 text-lg font-bold">
          أحسنت! أنهيتها في {moves} محاولة.
        </p>
      )}
      <Button variant="outline" className="mt-4 h-11" onClick={restart}>
        لعبة جديدة
      </Button>
    </div>
  );
}

interface Question {
  text: string;
  answer: number;
  options: number[];
}

function makeQuestion(): Question {
  const kind = rand(3);
  let a = rand(40) + 5;
  let b = rand(30) + 3;
  let answer = a + b;
  let sign = "+";
  if (kind === 1) {
    if (b > a) [a, b] = [b, a];
    answer = a - b;
    sign = "−";
  } else if (kind === 2) {
    a = rand(10) + 2;
    b = rand(10) + 2;
    answer = a * b;
    sign = "×";
  }
  const options = new Set([answer]);
  while (options.size < 4) options.add(Math.max(0, answer + rand(21) - 10));
  return { text: `${a} ${sign} ${b}`, answer, options: shuffle([...options]) };
}

const MATH_SECONDS = 45;

function QuickMath({ best, onScore }: GameProps) {
  const [left, setLeft] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const scoreRef = useRef(0);
  scoreRef.current = score;
  const report = useRef(onScore);
  report.current = onScore;
  const playing = left !== null && left > 0;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setLeft((n) => {
        if (n === null) return n;
        if (n <= 1) report.current(scoreRef.current);
        return n - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing]);

  function start() {
    setScore(0);
    setQuestion(makeQuestion());
    setLeft(MATH_SECONDS);
  }

  function answer(value: number) {
    if (!question) return;
    if (value === question.answer) {
      playTone(880, 0.1);
      setScore(score + 1);
    } else {
      playTone(220, 0.2);
    }
    setQuestion(makeQuestion());
  }

  if (!playing || !question) {
    return (
      <div className="text-center">
        {left === 0 && (
          <p role="status" className="text-lg font-bold" data-testid="math-result">
            انتهى الوقت! أجبت {score} إجابة صحيحة.
          </p>
        )}
        {best !== undefined && <p className="mt-1 text-sm text-muted-foreground">أفضل نتيجة: {best}</p>}
        <Button className="mt-4 h-12 text-base" onClick={start}>
          {left === 0 ? "العب مرة أخرى" : "ابدأ"}
        </Button>
      </div>
    );
  }

  return (
    <div className="text-center">
      <p className="text-sm text-muted-foreground">
        الوقت: <span className="tabular-nums">{left}</span> ث · الصحيحة: <span data-testid="math-score">{score}</span>
      </p>
      <p className="mt-4 text-5xl font-bold tabular-nums" dir="ltr" data-testid="math-question">
        {question.text}
      </p>
      <div className="mx-auto mt-5 grid max-w-xs grid-cols-2 gap-2">
        {question.options.map((option) => (
          <Button key={option} variant="outline" className="h-14 text-xl tabular-nums" onClick={() => answer(option)}>
            {option}
          </Button>
        ))}
      </div>
    </div>
  );
}

const TONES = [262, 294, 330, 349, 392, 440, 494, 523, 587];

function Sequence({ best, onScore }: GameProps) {
  const [sequence, setSequence] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [showing, setShowing] = useState(false);
  const [position, setPosition] = useState(0);
  const [lost, setLost] = useState<number | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  function show(next: number[]) {
    setSequence(next);
    setPosition(0);
    setShowing(true);
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = next.flatMap((cell, i) => [
      window.setTimeout(() => {
        setLit(cell);
        playTone(TONES[cell] ?? 440, 0.2);
      }, 600 + i * 650),
      window.setTimeout(() => setLit(null), 600 + i * 650 + 420),
    ]);
    timers.current.push(window.setTimeout(() => setShowing(false), 600 + next.length * 650));
  }

  function press(cell: number) {
    if (showing || sequence.length === 0 || lost !== null) return;
    if (cell !== sequence[position]) {
      playTone(180, 0.4);
      const level = sequence.length - 1;
      setLost(level);
      onScore(level);
      return;
    }
    playTone(TONES[cell] ?? 440, 0.15);
    if (position + 1 === sequence.length) show([...sequence, rand(9)]);
    else setPosition(position + 1);
  }

  const idle = sequence.length === 0 || lost !== null;

  return (
    <div className="text-center">
      <p className="text-sm text-muted-foreground" data-testid="sequence-level">
        {idle ? "اضغط ابدأ ثم راقب المربعات" : showing ? "راقب…" : "دورك: أعد الترتيب"} · المستوى:{" "}
        {Math.max(0, sequence.length - (lost !== null ? 1 : 0))}
        {best !== undefined && ` · أفضل نتيجة: ${best}`}
      </p>
      <div className="mx-auto mt-4 grid max-w-xs grid-cols-3 gap-2" dir="ltr">
        {Array.from({ length: 9 }, (_, cell) => (
          <button
            key={cell}
            type="button"
            aria-label={`مربع ${cell + 1}`}
            data-lit={lit === cell}
            onClick={() => press(cell)}
            className={cn(
              "aspect-square cursor-pointer rounded-xl border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
              lit === cell ? "border-primary bg-primary" : "border-border bg-muted active:bg-primary/60",
            )}
          />
        ))}
      </div>
      {lost !== null && (
        <p role="status" className="mt-4 text-lg font-bold">
          انتهت اللعبة. وصلت إلى المستوى {lost}.
        </p>
      )}
      {idle && (
        <Button
          className="mt-4 h-12 text-base"
          onClick={() => {
            setLost(null);
            show([rand(9)]);
          }}
        >
          {lost !== null ? "العب مرة أخرى" : "ابدأ"}
        </Button>
      )}
    </div>
  );
}
