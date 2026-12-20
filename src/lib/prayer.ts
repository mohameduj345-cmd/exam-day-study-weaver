// Prayer times computed on the device, with no internet.
import { CalculationMethod, Coordinates, PrayerTimes, type CalculationParameters } from "adhan";
import type { PrayerSlot } from "./reminders";

export type MethodKey = "egyptian" | "ummAlQura" | "mwl" | "dubai" | "kuwait" | "qatar" | "karachi";

export const METHODS: { key: MethodKey; label: string }[] = [
  { key: "egyptian", label: "الهيئة المصرية العامة للمساحة" },
  { key: "ummAlQura", label: "أم القرى (مكة المكرمة)" },
  { key: "mwl", label: "رابطة العالم الإسلامي" },
  { key: "dubai", label: "دبي" },
  { key: "kuwait", label: "الكويت" },
  { key: "qatar", label: "قطر" },
  { key: "karachi", label: "جامعة العلوم الإسلامية بكراتشي" },
];

function params(method: MethodKey): CalculationParameters {
  switch (method) {
    case "egyptian":
      return CalculationMethod.Egyptian();
    case "ummAlQura":
      return CalculationMethod.UmmAlQura();
    case "dubai":
      return CalculationMethod.Dubai();
    case "kuwait":
      return CalculationMethod.Kuwait();
    case "qatar":
      return CalculationMethod.Qatar();
    case "karachi":
      return CalculationMethod.Karachi();
    default:
      return CalculationMethod.MuslimWorldLeague();
  }
}

export interface City {
  name: string;
  lat: number;
  lng: number;
}

export const CITIES: (City & { method: MethodKey })[] = [
  { name: "القاهرة", lat: 30.0444, lng: 31.2357, method: "egyptian" },
  { name: "الجيزة", lat: 30.0131, lng: 31.2089, method: "egyptian" },
  { name: "الإسكندرية", lat: 31.2001, lng: 29.9187, method: "egyptian" },
  { name: "المنصورة", lat: 31.0409, lng: 31.3785, method: "egyptian" },
  { name: "طنطا", lat: 30.7865, lng: 31.0004, method: "egyptian" },
  { name: "أسيوط", lat: 27.1809, lng: 31.1837, method: "egyptian" },
  { name: "الأقصر", lat: 25.6872, lng: 32.6396, method: "egyptian" },
  { name: "أسوان", lat: 24.0889, lng: 32.8998, method: "egyptian" },
  { name: "مكة المكرمة", lat: 21.4225, lng: 39.8262, method: "ummAlQura" },
  { name: "المدينة المنورة", lat: 24.4672, lng: 39.6111, method: "ummAlQura" },
  { name: "الرياض", lat: 24.7136, lng: 46.6753, method: "ummAlQura" },
  { name: "جدة", lat: 21.5433, lng: 39.1728, method: "ummAlQura" },
  { name: "الدمام", lat: 26.4207, lng: 50.0888, method: "ummAlQura" },
  { name: "دبي", lat: 25.2048, lng: 55.2708, method: "dubai" },
  { name: "أبوظبي", lat: 24.4539, lng: 54.3773, method: "dubai" },
  { name: "الكويت", lat: 29.3759, lng: 47.9774, method: "kuwait" },
  { name: "الدوحة", lat: 25.2854, lng: 51.531, method: "qatar" },
  { name: "عمّان", lat: 31.9539, lng: 35.9106, method: "mwl" },
  { name: "القدس", lat: 31.7683, lng: 35.2137, method: "mwl" },
  { name: "بيروت", lat: 33.8938, lng: 35.5018, method: "mwl" },
  { name: "دمشق", lat: 33.5138, lng: 36.2765, method: "mwl" },
  { name: "بغداد", lat: 33.3152, lng: 44.3661, method: "mwl" },
  { name: "صنعاء", lat: 15.3694, lng: 44.191, method: "mwl" },
  { name: "الخرطوم", lat: 15.5007, lng: 32.5599, method: "egyptian" },
  { name: "طرابلس", lat: 32.8872, lng: 13.1913, method: "egyptian" },
  { name: "تونس", lat: 36.8065, lng: 10.1815, method: "mwl" },
  { name: "الجزائر", lat: 36.7538, lng: 3.0588, method: "mwl" },
  { name: "الدار البيضاء", lat: 33.5731, lng: -7.5898, method: "mwl" },
];

export const PRAYER_KEYS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

/** The day's times in the device's own clock, sunrise included for reference. */
export function prayerSlots(city: City, method: MethodKey, date: Date): PrayerSlot[] {
  const times = new PrayerTimes(new Coordinates(city.lat, city.lng), date, params(method));
  const slot = (key: string, label: string, at: Date): PrayerSlot => ({
    key,
    label,
    minutes: at.getHours() * 60 + at.getMinutes(),
  });
  return [
    slot("fajr", "الفجر", times.fajr),
    slot("sunrise", "الشروق", times.sunrise),
    slot("dhuhr", "الظهر", times.dhuhr),
    slot("asr", "العصر", times.asr),
    slot("maghrib", "المغرب", times.maghrib),
    slot("isha", "العشاء", times.isha),
  ];
}

/** 05:07 → "5:07 ص" */
export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`;
}

export function formatClockTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return formatTime((h ?? 0) * 60 + (m ?? 0));
}
