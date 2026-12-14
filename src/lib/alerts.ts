import { isPermissionGranted, requestPermission, sendNotification } from "@tauri-apps/plugin-notification";
import { usePrefs } from "../store/prefsStore";

// Health of the last result: null until the first reply of a run.
let lastOk: boolean | null = null;

/** Forget the previous run, so the first failure of a new run alerts. */
export function resetAlerts() { lastOk = null; }

/** Ask for notification permission (call from a click so the OS prompt shows). */
export async function ensureNotifyPermission(): Promise<boolean> {
  try {
    if (await isPermissionGranted()) return true;
    return (await requestPermission()) === "granted";
  } catch {
    return false;
  }
}

function hostOf(url: string): string {
  try { return new URL(url).host || url; } catch { return url || "Your API"; }
}

/**
 * Record one result. Alerts only on a change: healthy → failing ("isn't answering")
 * and failing → healthy ("awake again"), so a long outage is one notification, not hundreds.
 */
export function reportResult(ok: boolean, url: string, detail: string) {
  const prev = lastOk;
  lastOk = ok;
  if (!usePrefs.getState().alerts) return;
  if (ok === prev || (ok && prev === null)) return;
  const host = hostOf(url);
  const title = ok ? `${host} is awake again` : `${host} isn't answering`;
  ensureNotifyPermission().then((granted) => {
    if (granted) sendNotification({ title: `おはよう · ${title}`, body: detail });
  });
}
