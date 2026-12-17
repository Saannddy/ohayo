/** "60" → "1 min", "90" → "90 s", "7200" → "2 h". */
export function humanSeconds(raw: string): string {
  const n = Number(raw);
  if (!raw || !Number.isFinite(n) || n <= 0) return "? s";
  if (n % 3600 === 0) return `${n / 3600} h`;
  if (n % 60 === 0) return `${n / 60} min`;
  return `${n} s`;
}

/** "every 10 min", "5× every 2 s", "once": the little cadence note from the cover. */
export function cadence(mode: string, interval: string, count: string, stopTime: string): string {
  const every = `every ${humanSeconds(interval)}`;
  if (mode === "single") return "once";
  if (mode === "count") return `${count || "?"}× ${every}`;
  return stopTime ? `${every} until ${stopTime}` : every;
}
