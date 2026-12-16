import { BellOff, BellRing, Download, Trash2 } from "lucide-react";
import { logToJson, logToMarkdown, type LogContext } from "../lib/report/logReport";
import { saveAs, stamp } from "../lib/saveFile";
import { editorSpec } from "../lib/editor";
import { cadence } from "../lib/cadence";
import { baseName } from "../lib/folders";
import { CopyForAI } from "./CopyForAI";
import { usePrefs } from "../store/prefsStore";
import { ensureNotifyPermission } from "../lib/alerts";
import { useAppStore } from "../store/appStore";
import { StatusDot } from "./StatusDot";

export function LogHeader() {
  const { logEntries, statusMessage, statusColor, clearLog } = useAppStore();

  const exportLog = async () => {
    if (!logEntries.length) return;
    const ctx = logContext();
    await saveAs("Export response log", `ohayo-log-${stamp()}`, [
      { name: "Markdown (best for AI)", ext: "md", render: () => logToMarkdown(logEntries, ctx) },
      { name: "JSON", ext: "json", render: () => logToJson(logEntries, ctx) },
    ]);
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
        <CopyForAI disabled={!logEntries.length} text={() => logToMarkdown(useAppStore.getState().logEntries, logContext())} />
        <button onClick={exportLog} disabled={!logEntries.length} title="Save as Markdown (.md) or JSON" className="btn-secondary disabled:opacity-30 disabled:cursor-not-allowed">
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

/** What was being sent, for the top of an export. */
function logContext(): LogContext {
  const s = useAppStore.getState();
  return {
    requestName: s.activeRequestPath ? baseName(s.activeRequestPath) : null,
    spec: editorSpec(),
    environment: s.activeEnvName,
    schedule: cadence(s.mode, s.interval, s.count, s.stopTime),
  };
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
