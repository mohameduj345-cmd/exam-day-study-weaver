import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { askNotifyPermission, notifyStatus, showDeviceNotification, type NotifyStatus } from "@/lib/notify";
import type { Settings } from "@/hooks/use-planner";

interface Props {
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
}

const TOGGLES: { key: "taskAlerts" | "prayerAlerts" | "adhkarAlerts"; label: string; hint: string }[] = [
  { key: "taskAlerts", label: "تنبيه عند وقت كل مهمة ومادة", hint: "عند الوقت الذي حدّدته لها." },
  { key: "prayerAlerts", label: "تنبيه عند كل صلاة", hint: "يحتاج اختيار مدينتك في صفحة الصلاة." },
  { key: "adhkarAlerts", label: "تذكير بأذكار الصباح والمساء", hint: "بعد الفجر وبعد العصر." },
];

export function AlertSettings({ settings, onSettings }: Props) {
  const [status, setStatus] = useState<NotifyStatus>("default");
  const [message, setMessage] = useState("");

  useEffect(() => setStatus(notifyStatus()), []);

  async function enable() {
    const result = await askNotifyPermission();
    setStatus(result);
    if (result === "granted") {
      onSettings({ notify: true });
      const shown = await showDeviceNotification("حنين", "تم تفعيل التنبيهات على جهازك.", "enabled");
      setMessage(shown ? "تم تفعيل التنبيهات." : "سُمح بالتنبيهات، لكن جهازك لم يعرض التنبيه التجريبي.");
    } else if (result === "denied") {
      setMessage("التنبيهات مرفوضة من إعدادات المتصفح. اسمح بها لهذا الموقع ثم حاول مرة أخرى.");
    } else if (result === "unsupported") {
      setMessage("هذا المتصفح لا يدعم التنبيهات. على الآيفون أضف الموقع إلى الشاشة الرئيسية أولاً.");
    } else {
      setMessage("لم يُسمح بالتنبيهات بعد. جرّب من الموقع المنشور لا من المعاينة.");
    }
  }

  const active = settings.notify && status === "granted";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
          {active ? <BellRing className="mt-1 size-6" /> : <BellOff className="mt-1 size-6 text-muted-foreground" />}
          <div>
            <h2 className="text-lg font-bold">تنبيهات الجهاز</h2>
            <p className="mt-1 text-sm text-muted-foreground" data-testid="notify-state">
              {active ? "مفعّلة على هذا الجهاز." : "غير مفعّلة. التنبيهات تظهر داخل الموقع فقط."}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {active ? (
            <>
              <Button
                variant="outline"
                className="h-11"
                onClick={async () => {
                  const shown = await showDeviceNotification("حنين", "هذا تنبيه تجريبي.", "test");
                  setMessage(shown ? "أُرسل تنبيه تجريبي." : "لم يعرض جهازك التنبيه.");
                }}
              >
                <Bell />
                جرّب تنبيهاً
              </Button>
              <Button variant="ghost" className="h-11" onClick={() => onSettings({ notify: false })}>
                أوقف تنبيهات الجهاز
              </Button>
            </>
          ) : (
            <Button className="h-11" onClick={enable}>
              <Bell />
              فعّل التنبيهات
            </Button>
          )}
        </div>
        {message && (
          <p role="status" className="mt-3 text-sm font-medium">
            {message}
          </p>
        )}
        <p className="mt-4 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
          لأن حنين يعمل بلا إنترنت، تصلك التنبيهات ما دام مفتوحاً أو في الخلفية. إن كان مغلقاً فسيذكّرك
          بمهام اليوم والامتحانات فور فتحه.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-paper">
        <h2 className="text-lg font-bold">ما الذي أذكّرك به؟</h2>
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="daily-time">وقت التذكير اليومي بمهام اليوم ودروسه</Label>
          <Input
            id="daily-time"
            type="time"
            value={settings.dailyTime}
            onChange={(e) => e.target.value && onSettings({ dailyTime: e.target.value })}
            className="h-11 w-36 bg-background"
          />
          <p className="text-xs text-muted-foreground">
            ومعه تنبيه الامتحانات: يبدأ قبل الامتحان بثلاثة أيام ويستمر حتى يوم الامتحان.
          </p>
        </div>
        <ul className="mt-5 space-y-4">
          {TOGGLES.map((toggle) => (
            <li key={toggle.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div>
                <Label htmlFor={toggle.key}>{toggle.label}</Label>
                <p className="text-xs text-muted-foreground">{toggle.hint}</p>
              </div>
              <Switch
                id={toggle.key}
                dir="ltr"
                checked={settings[toggle.key]}
                onCheckedChange={(value) => onSettings({ [toggle.key]: value })}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
