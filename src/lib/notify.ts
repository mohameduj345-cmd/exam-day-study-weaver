// Device notifications. They need the user's permission and never use the network.

export type NotifyStatus = "unsupported" | "default" | "granted" | "denied";

export function notifyStatus(): NotifyStatus {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function askNotifyPermission(): Promise<NotifyStatus> {
  if (notifyStatus() === "unsupported") return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return notifyStatus();
  }
}

/** Shows a notification on the device. Returns false when the device refused it. */
export async function showDeviceNotification(title: string, body: string, tag: string): Promise<boolean> {
  if (notifyStatus() !== "granted") return false;
  const options: NotificationOptions = {
    body,
    tag,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    dir: "rtl",
    lang: "ar",
  };
  try {
    // Phones only allow notifications through the installed worker.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, options);
      return true;
    }
  } catch {
    // Fall through to the page notification.
  }
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
