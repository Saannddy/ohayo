import { create } from "zustand";

const ALERTS_KEY = "ohayo.alerts";

function readAlerts(): boolean {
  try { return localStorage.getItem(ALERTS_KEY) !== "off"; } catch { return true; }
}

/** Small user preferences, kept apart from the main app store. */
export const usePrefs = create<{ alerts: boolean; setAlerts: (on: boolean) => void }>((set) => ({
  alerts: readAlerts(),
  setAlerts: (on) => {
    try { localStorage.setItem(ALERTS_KEY, on ? "on" : "off"); } catch { /* storage unavailable */ }
    set({ alerts: on });
  },
}));
