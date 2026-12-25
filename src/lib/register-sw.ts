// The only place the offline service worker is registered.
// It never registers in dev, inside an iframe, or on Lovable preview hosts.
const SW_URL = "/sw.js";

function isPreviewHost(hostname: string): boolean {
  const lovableDomains = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
  const label = hostname.split(".")[0] ?? "";
  if (lovableDomains.some((d) => hostname.endsWith(d))) {
    if (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label)) return true;
    if (/^project--.+-dev$/.test(label)) return true;
  }
  const exactOrSub = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];
  return exactOrSub.some((d) => hostname === d || hostname.endsWith(`.${d}`));
}

function isRefused(): boolean {
  if (!import.meta.env.PROD) return true;
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }
  if (isPreviewHost(window.location.hostname.toLowerCase())) return true;
  if (new URLSearchParams(window.location.search).get("sw") === "off") return true;
  return false;
}

async function unregisterAppWorkers(): Promise<void> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.allSettled(
    registrations
      .filter((r) => {
        const script = r.active?.scriptURL ?? r.waiting?.scriptURL ?? r.installing?.scriptURL;
        return script ? new URL(script).pathname === SW_URL : false;
      })
      .map((r) => r.unregister()),
  );
}

export async function registerAppServiceWorker(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    if (isRefused()) {
      await unregisterAppWorkers();
      return;
    }
    const registration = await navigator.serviceWorker.register(SW_URL);
    await navigator.serviceWorker.ready;
    try {
      const cache = await caches.open(`workbox-runtime-${registration.scope}`);
      const path = window.location.pathname;
      // The home page is saved too, so the installed app opens offline from its icon.
      for (const page of new Set([path, "/"])) {
        if (!(await cache.match(page))) await cache.add(page);
      }
    } catch {
      // The page is cached on the next visit instead.
    }
  } catch {
    // Offline support is optional; the app works online without it.
  }
}
