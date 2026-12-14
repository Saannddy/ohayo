import { useLayoutEffect, useRef } from "react";
import { useAppStore } from "../store/appStore";
import { LogHeader } from "./LogHeader";
import { StatsRow } from "./StatsRow";
import { LogEntries } from "./LogEntries";

export function LogPanel() {
  const { progress, isRunning } = useAppStore();
  const pct = Math.min(100, Math.max(0, progress * 100));

  // The bar drains right → left, one 1 s linear step per countdown tick.
  // Any increase means a new cycle began: snap to the far right first, then
  // ease toward the new target. (The "sent" refill and the first tick land a
  // few ms apart and can arrive in one render; animating the refill would
  // let that tick retarget it and the bar would only reach halfway.)
  const barRef = useRef<HTMLDivElement>(null);
  const prev = useRef(0);
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    if (pct > prev.current) {
      el.style.transition = "none";
      el.style.width = "100%";
      void el.offsetWidth; // commit the snap before transitioning again
      el.style.transition = "";
    }
    el.style.width = `${pct}%`;
    prev.current = pct;
  }, [pct]);

  return (
    <div className="glass-card flex flex-col h-full overflow-hidden">
      <div className="flex flex-col gap-3 p-4 flex-1 min-h-0">
        <LogHeader />

        {/* Wake-up progress: a pastel sunrise with the sun riding the tip */}
        <div
          className="wake-track"
          role="progressbar"
          aria-label="Time until next request"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
        >
          <div
            ref={barRef}
            className="wake-bar"
          >
            {isRunning && <span className="wake-knob" />}
          </div>
        </div>

        <StatsRow />
        <LogEntries />
      </div>
    </div>
  );
}
