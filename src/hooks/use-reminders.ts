import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { showDeviceNotification } from "@/lib/notify";
import { toISO } from "@/lib/planner";
import { dueReminders, type Reminder } from "@/lib/reminders";

const FIRED_KEY = "haneen:fired:v1";

function readFired(today: string): string[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(FIRED_KEY) ?? "null") as {
      date: string;
      keys: string[];
    } | null;
    return saved && saved.date === today && Array.isArray(saved.keys) ? saved.keys : [];
  } catch {
    return [];
  }
}

/**
 * Shows each due alert once a day: always inside the page, and on the device
 * too when the user turned notifications on.
 */
export function useReminders(reminders: Reminder[], deviceNotifications: boolean) {
  const latest = useRef({ reminders, deviceNotifications });
  latest.current = { reminders, deviceNotifications };

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const today = toISO(now);
      const fired = readFired(today);
      const due = dueReminders(latest.current.reminders, now.getHours() * 60 + now.getMinutes(), fired);
      if (due.length === 0) return;
      try {
        window.localStorage.setItem(
          FIRED_KEY,
          JSON.stringify({ date: today, keys: [...fired, ...due.map((r) => r.key)] }),
        );
      } catch {
        // Without storage an alert may repeat after a reload.
      }
      for (const r of due) {
        toast(r.title, { description: r.body, duration: 12_000 });
        if (latest.current.deviceNotifications) void showDeviceNotification(r.title, r.body, r.key);
      }
    };
    const first = window.setTimeout(check, 1500);
    const timer = window.setInterval(check, 20_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
}
