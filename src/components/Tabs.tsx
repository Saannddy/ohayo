import { useState } from "react";
import { AlarmClock, Braces, FlaskConical, ListTree } from "lucide-react";
import { SendModeTab } from "./tabs/SendModeTab";
import { HeadersTab } from "./tabs/HeadersTab";
import { BodyTab } from "./tabs/BodyTab";
import { GraphqlTab } from "./tabs/GraphqlTab";
import { GrpcTab } from "./tabs/GrpcTab";
import { TestsTab } from "./tabs/TestsTab";
import { useAppStore } from "../store/appStore";

type TabKey = "mode" | "headers" | "body" | "tests";

const BODY_LABEL = { http: "Body", graphql: "Query", trpc: "Input", grpc: "Message" } as const;

export function Tabs() {
  const [active, setActive] = useState<TabKey>("mode");
  const { headers, proto } = useAppStore();
  const activeHeaders = headers.filter((h) => h.key.trim()).length;
  const tabs: { key: TabKey; label: string; icon: typeof Braces }[] = [
    { key: "mode",    label: "Send mode", icon: AlarmClock },
    { key: "headers", label: proto.protocol === "grpc" ? "Metadata" : "Headers", icon: ListTree },
    { key: "body",    label: BODY_LABEL[proto.protocol], icon: Braces },
    { key: "tests",   label: "Tests", icon: FlaskConical },
  ];

  return (
    <div className="glass-card overflow-hidden">
      {/* Tab bar */}
      <div className="px-3 pt-3">
        <div className="seg" role="tablist">
          {tabs.map(({ key, label, icon: Icon }) => {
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
                {key === "tests" && proto.expect.trim() && (
                  <span className="w-1.5 h-1.5 rounded-full bg-success" aria-label="has checks" />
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
        {active === "body" && (proto.protocol === "graphql" ? <GraphqlTab /> : proto.protocol === "grpc" ? <GrpcTab /> : <BodyTab />)}
        {active === "tests"   && <TestsTab />}
      </div>
    </div>
  );
}
