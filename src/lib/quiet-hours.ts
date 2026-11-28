import { addDays, utcToZoned, zonedToUtc } from "./time";

/** True when local "HH:MM" falls inside [start, end). The window may cross midnight (21:00–08:00). */
export function isQuietTime(time: string, start: string, end: string): boolean {
  if (start === end) return false;
  return start < end ? time >= start && time < end : time >= start || time < end;
}

/** Earliest instant (ms) at or after `now` that is outside the quiet window, in the company's time zone. */
export function quietRelease(now: number, start: string, end: string, tz: string): number {
  const local = utcToZoned(new Date(now).toISOString(), tz);
  if (!isQuietTime(local.time, start, end)) return now;
  // Inside the window: it ends at `end` today if we are past midnight, otherwise tomorrow.
  const date = start < end || local.time < end ? local.date : addDays(local.date, 1);
  return Date.parse(zonedToUtc(date, end, tz));
}
