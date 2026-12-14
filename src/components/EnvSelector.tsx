import { Layers } from "lucide-react";
import { useAppStore } from "../store/appStore";
import { Dropdown } from "./Dropdown";

const NONE = "__none__";

export function EnvSelector() {
  const { environments, activeEnvName, setActiveEnvName } = useAppStore();

  const options = [
    { value: NONE, label: <span className="text-text-muted">No environment</span> },
    ...environments.map((e) => ({
      value: e.name,
      label: (
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-lav flex-shrink-0" />
          <span className="truncate">{e.name}</span>
          <span className="ml-auto text-[11px] text-text-muted tabular">{Object.keys(e.vars).length} {Object.keys(e.vars).length === 1 ? "var" : "vars"}</span>
        </span>
      ),
    })),
  ];

  return (
    <Dropdown
      value={activeEnvName ?? NONE}
      onChange={(v) => setActiveEnvName(v === NONE ? null : v)}
      options={options}
      ariaLabel="Active environment"
      title="Active environment"
      align="right"
      menuWidth={220}
      renderValue={() => (
        <span className="flex items-center gap-2">
          <Layers size={14} className={activeEnvName ? "text-accent" : "text-text-muted"} />
          <span className={activeEnvName ? "text-text-primary" : ""}>{activeEnvName ?? "No environment"}</span>
        </span>
      )}
      className="h-9 pl-3 pr-2.5 rounded-xl bg-card border border-border shadow-sticker text-[13px] text-text-secondary
                 hover:border-lav/60 max-w-[220px]"
    />
  );
}
