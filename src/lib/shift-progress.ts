/** Pure helpers for the live shift card. No JSX, no i18n: the component formats the words. */

export type Hms = { h: number; m: number; s: number };

export function elapsedSeconds(sinceMs: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - sinceMs) / 1000));
}

export function toHms(totalSeconds: number): Hms {
  const t = Math.max(0, Math.floor(totalSeconds));
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

export function formatHms(totalSeconds: number): string {
  const { h, m, s } = toHms(totalSeconds);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Share of the shift elapsed, clamped to 0..1. */
export function shiftProgress(startMs: number, endMs: number, nowMs: number): number {
  if (endMs <= startMs) return nowMs >= endMs ? 1 : 0;
  return Math.min(1, Math.max(0, (nowMs - startMs) / (endMs - startMs)));
}

/** Whole minutes left (rounded up) or over (rounded down) relative to the shift end. */
export function remainingMinutes(endMs: number, nowMs: number): { left: number; over: number } {
  const diff = endMs - nowMs;
  if (diff > 0) return { left: Math.ceil(diff / 60_000), over: 0 };
  return { left: 0, over: Math.floor(-diff / 60_000) };
}

/** Minutes until the shift starts, only when it is in the future and within the window; else null. */
export function startsInMinutes(startMs: number, nowMs: number, windowMinutes = 120): number | null {
  const diff = startMs - nowMs;
  if (diff <= 0) return null;
  const m = Math.ceil(diff / 60_000);
  return m < windowMinutes ? m : null;
}

export function splitMinutes(total: number): { h: number; m: number } {
  const t = Math.max(0, Math.floor(total));
  return { h: Math.floor(t / 60), m: t % 60 };
}
