import { addDays } from "./time";

/** `count` consecutive local dates starting at `from` (YYYY-MM-DD). */
export function rollingDays(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

/** Groups items by their `date`, preserving input order within each day. */
export function groupByDate<T extends { date: string }>(items: T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const item of items) out.set(item.date, [...(out.get(item.date) ?? []), item]);
  return out;
}

/** Which of `days` have at least one item. */
export function hasShiftMap(days: string[], items: { date: string }[]): Record<string, boolean> {
  const dates = new Set(items.map((i) => i.date));
  return Object.fromEntries(days.map((d) => [d, dates.has(d)]));
}

export function dayAnchor(date: string): string {
  return `day-${date}`;
}
