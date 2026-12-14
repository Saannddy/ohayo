import { useAppStore } from "../store/appStore";

export function StatusDot() {
  const { isRunning, statusColor } = useAppStore();

  const color =
    isRunning ? "bg-success"
    : statusColor === "danger" ? "bg-danger"
    : "bg-text-muted/50";

  return (
    <span className="relative inline-flex items-center justify-center w-3 h-3 flex-shrink-0" aria-hidden>
      {isRunning && <span className="absolute inset-0 rounded-full bg-success/50 animate-ping" />}
      <span className={`relative w-2 h-2 rounded-full transition-colors duration-300 ${color} ${isRunning ? "shadow-glow-success" : ""}`} />
    </span>
  );
}
