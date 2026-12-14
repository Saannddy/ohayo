import { useState } from "react";
import { AlarmClock, Braces, ListTree } from "lucide-react";
import { SendModeTab } from "./tabs/SendModeTab";
import { HeadersTab } from "./tabs/HeadersTab";
import { BodyTab } from "./tabs/BodyTab";
import { useAppStore } from "../store/appStore";

type TabKey = "mode" | "headers" | "body";

const TABS: { key: TabKey; label: string; icon: typeof Braces }[] = [
  { key: "mode",    label: "Send mode", icon: AlarmClock },
  { key: "headers", label: "Headers",   icon: ListTree },
  { key: "body",    label: "Body",      icon: Braces },
];

export function Tabs() {
  const [active, setActive] = useState<TabKey>("mode");
  const { headers } = useAppStore();
  const activeHeaders = headers.filter((h) => h.key.trim()).length;

  return (
    <div className="glass-card overflow-hidden">
      {/* Tab bar */}
      <div className="px-3 pt-3">
        <div className="seg" role="tablist">
          {TABS.map(({ key, label, icon: Icon }) => {
            const isActive = active === key;
            return (
              <button
                key={key}
                role="tab"
                aria-selected={isActive}
                data-active={isActive}
                onClick={() => setActive(key)}
                className="seg-item"
              >
                <Icon size={13} className={isActive ? "text-accent" : ""} />
                {label}
                {key === "headers" && activeHeaders > 0 && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full text-[10px] leading-4 text-center bg-accent-soft text-accent font-semibold tabular">
                    {activeHeaders}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="px-4">
        {active === "mode"    && <SendModeTab />}
        {active === "headers" && <HeadersTab />}
        {active === "body"    && <BodyTab />}
      </div>
    </div>
  );
}
