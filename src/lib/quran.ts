// The weekly reading of the Quran: 35 readings, one after each prayer, Saturday to Friday.
import { PORTIONS, SURAH_NAMES } from "./quran-index";
import { fromISO } from "./planner";
import { PRAYER_KEYS } from "./prayer";

export const PORTIONS_PER_WEEK = 35;

export interface Portion {
  /** 0 to 34 inside the week. */
  index: number;
  fromSurah: number;
  fromVerse: number;
  toSurah: number;
  toVerse: number;
}

/** Day of the reading week: Saturday is 0 and Friday, the day it ends, is 6. */
export function wirdDay(date: string): number {
  return (fromISO(date).getDay() + 1) % 7;
}

export function portionAt(index: number): Portion {
  const row = PORTIONS[index] ?? PORTIONS[0] ?? [1, 1, 1, 7];
  return { index, fromSurah: row[0], fromVerse: row[1], toSurah: row[2], toVerse: row[3] };
}

/** The reading that belongs to a prayer on a date; null for anything that is not one of the five. */
export function portionFor(date: string, prayerKey: string): Portion | null {
  const prayer = (PRAYER_KEYS as readonly string[]).indexOf(prayerKey);
  return prayer < 0 ? null : portionAt(wirdDay(date) * 5 + prayer);
}

export function surahName(surah: number): string {
  return SURAH_NAMES[surah - 1] ?? "";
}

export function portionLabel(p: Portion): string {
  const from = `${surahName(p.fromSurah)} ${p.fromVerse}`;
  return p.fromSurah === p.toSurah
    ? `${from} – ${p.toVerse}`
    : `${from} – ${surahName(p.toSurah)} ${p.toVerse}`;
}

export interface Verse {
  surah: number;
  verse: number;
  text: string;
}

/** The verses of a reading, in order. */
export function portionVerses(quran: string[][], p: Portion): Verse[] {
  const out: Verse[] = [];
  for (let s = p.fromSurah; s <= p.toSurah; s += 1) {
    const verses = quran[s - 1] ?? [];
    const first = s === p.fromSurah ? p.fromVerse : 1;
    const last = s === p.toSurah ? p.toVerse : verses.length;
    for (let v = first; v <= last; v += 1) out.push({ surah: s, verse: v, text: verses[v - 1] ?? "" });
  }
  return out;
}

export function surahVerses(quran: string[][], surah: number): Verse[] {
  return (quran[surah - 1] ?? []).map((text, i) => ({ surah, verse: i + 1, text }));
}

/** Readings ticked from Saturday up to this date. `log` maps a date to the prayers whose reading is done. */
export function weekProgress(log: Record<string, string[]>, date: string, addDays: (d: string, n: number) => string): number {
  let done = 0;
  for (let back = wirdDay(date); back >= 0; back -= 1) done += (log[addDays(date, -back)] ?? []).length;
  return done;
}

let loaded: Promise<string[][]> | null = null;

/** The whole text, read once from the file saved on the device. Browser only. */
export function loadQuran(): Promise<string[][]> {
  loaded ??= fetch("/quran.json")
    .then((res) => {
      if (!res.ok) throw new Error("quran file missing");
      return res.json() as Promise<string[][]>;
    })
    .catch((error: unknown) => {
      loaded = null;
      throw error;
    });
  return loaded;
}
