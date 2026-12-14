import { BellOff, BellRing, Download, Trash2 } from "lucide-react";
import { usePrefs } from "../store/prefsStore";
import { ensureNotifyPermission } from "../lib/alerts";
import { useAppStore } from "../store/appStore";
import { StatusDot } from "./StatusDot";

export function LogHeader() {
  const { logEntries, statusMessage, statusColor, clearLog } = useAppStore();

  const exportLog = () => {
    if (!logEntries.length) return;
    const lines = logEntries.map((e) => {
      if (e.tag === "error") {
        return `[${e.timestamp}]  #${String(e.count).padStart(4, " ")}  ERROR    —  ${e.elapsedMs.toFixed(1).padStart(8)} ms  ${e.error}`;
      }
      return `[${e.timestamp}]  #${String(e.count).padStart(4, " ")}  ${e.method.padEnd(7)}  ${e.status}  ${e.elapsedMs.toFixed(1).padStart(8)} ms`;
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ohayo-log-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusTextColor =
    statusColor === "success" ? "text-success"
    : statusColor === "danger" ? "text-danger"
    : "text-text-muted";

  return (
    <div className="flex items-center gap-3">
      <span className="text-base font-semibold text-text-primary">Response log</span>

      <div className="flex items-center gap-2 h-7 pl-2.5 pr-3 rounded-full bg-surface border border-border/70 min-w-0">
        <StatusDot />
        <span className={`text-xs font-medium truncate ${statusTextColor} transition-colors`}>{statusMessage}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <AlertsToggle />
        <button onClick={exportLog} disabled={!logEntries.length} className="btn-secondary disabled:opacity-30 disabled:cursor-not-allowed">
          <Download size={13} />
          Export
        </button>
        <button onClick={clearLog} className="btn-secondary">
          <Trash2 size={13} />
          Clear
        </button>
      </div>
    </div>
  );
}

/** Desktop notification when the API stops answering, and again when it's back. */
function AlertsToggle() {
  const { alerts, setAlerts } = usePrefs();
  const toggle = async () => {
    if (alerts) { setAlerts(false); return; }
    setAlerts(true);
    await ensureNotifyPermission();
  };
  return (
    <button
      onClick={toggle}
      aria-pressed={alerts}
      title={alerts ? "Alerts on: you get a notification when the API goes down or comes back" : "Alerts off"}
      className={`btn-secondary ${alerts ? "text-text-primary" : ""}`}
    >
      {alerts ? <BellRing size={13} className="text-accent" /> : <BellOff size={13} />}
      {alerts ? "Alerts on" : "Alerts off"}
    </button>
  );
}
